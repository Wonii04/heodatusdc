// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title PiggyVault
/// @notice Noncustodial, multi-piggy savings vault for Arc Testnet ERC-20 USDC.
/// @dev Amounts are USDC base units (6 decimals). The supplied token must be the
///      intended standard, non-rebasing, non-fee-on-transfer USDC contract.
///      Direct token transfers are not credited and cannot be rescued.
///      All piggies share one USDC balance: if the USDC issuer ever blocklists
///      this contract, every payout would revert. This is disclosed in the UI.
contract PiggyVault is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum Kind { Personal, Social }
    enum LockMode { Goal, Time, Dual }
    enum Status { Active, Closed }

    struct Piggy {
        address owner;
        Kind kind;
        LockMode lockMode;
        Status status;
        bool autoRelease;
        uint64 unlockAt;
        uint64 coolingPeriod;
        uint64 createdAt;
        uint64 createdBlock;
        uint64 emergencyRequestedAt;
        uint128 target;
        uint128 saved;
        uint128 totalRaised;
        string name;
    }

    struct CreateParams {
        string name;
        Kind kind;
        LockMode lockMode;
        uint128 target;
        uint64 unlockAt;
        uint64 coolingPeriod;
        bool autoRelease;
    }

    error ZeroUSDCAddress();
    error InvalidMinDeposit();
    error InvalidNameLength(uint256 length);
    error InvalidCoolingPeriod(uint64 coolingPeriod);
    error TargetRequired();
    error UnlockTimeMustBeFuture();
    error PiggyNotFound(uint256 id);
    error PiggyNotActive(uint256 id);
    error OnlyPiggyOwner(uint256 id);
    error DepositBelowMinimum(uint256 amount, uint256 minimum);
    error EmergencyPending(uint256 id);
    error NoEmergencyRequest(uint256 id);
    error EmptyPiggy(uint256 id);
    error PiggyNotEmpty(uint256 id);
    error PiggyLocked(uint256 id);
    error PiggyUnlockedUseWithdraw(uint256 id);
    error CoolingPeriodNotElapsed(uint256 readyAt);
    error PiggyAmountOverflow(uint256 id);
    error ClockOverflow();

    event PiggyCreated(
        uint256 indexed id,
        address indexed owner,
        Kind kind,
        LockMode lockMode,
        uint128 target,
        uint64 unlockAt,
        uint64 coolingPeriod,
        bool autoRelease,
        string name
    );
    event Deposited(uint256 indexed id, address indexed contributor, uint256 amount);
    event Withdrawn(uint256 indexed id, address indexed owner, uint256 amount, address caller);
    event PiggyClosed(uint256 indexed id);
    event EmergencyRequested(uint256 indexed id, uint256 readyAt);
    event EmergencyCancelled(uint256 indexed id);
    event EmergencyConfirmed(uint256 indexed id, address indexed owner, uint256 amount);

    /// @notice Configured ERC-20 USDC; never changeable.
    IERC20 public immutable usdc;
    /// @notice Minimum deposit in USDC base units; never changeable.
    uint256 public immutable minDeposit;
    /// @notice Maximum number of contributors returned per page.
    uint256 public constant MAX_PAGE_SIZE = 100;

    uint256 private _piggyCount;
    mapping(uint256 => Piggy) private _piggies;
    mapping(address => uint256[]) public ownerPiggyIds;
    mapping(uint256 => mapping(address => uint256)) public contributions;
    mapping(uint256 => address[]) public contributors;
    mapping(address => uint256[]) public contributedIds;

    /// @param usdcAddress Arc Testnet USDC's ERC-20 address (not a native-token alias).
    /// @param minDeposit_ Positive minimum deposit in six-decimal USDC base units.
    constructor(address usdcAddress, uint256 minDeposit_) {
        if (usdcAddress == address(0)) revert ZeroUSDCAddress();
        if (minDeposit_ == 0 || minDeposit_ > type(uint128).max) revert InvalidMinDeposit();
        usdc = IERC20(usdcAddress);
        minDeposit = minDeposit_;
    }

    /// @notice Create a piggy with permanently fixed ownership and lock parameters.
    /// @return id Globally increasing piggy identifier, starting at one.
    function createPiggy(CreateParams calldata params) external returns (uint256 id) {
        uint256 nameLength = bytes(params.name).length;
        if (nameLength == 0 || nameLength > 48) revert InvalidNameLength(nameLength);
        uint64 coolingPeriod = params.coolingPeriod;
        if (
            coolingPeriod != 1 days && coolingPeriod != 3 days
                && coolingPeriod != 7 days && coolingPeriod != 30 days
        ) revert InvalidCoolingPeriod(coolingPeriod);
        if (params.lockMode != LockMode.Time && params.target == 0) revert TargetRequired();
        if (params.lockMode != LockMode.Goal && params.unlockAt <= block.timestamp) {
            revert UnlockTimeMustBeFuture();
        }
        if (block.timestamp > type(uint64).max || block.number > type(uint64).max) {
            revert ClockOverflow();
        }

        id = ++_piggyCount;
        Piggy storage piggy = _piggies[id];
        piggy.owner = msg.sender;
        piggy.kind = params.kind;
        piggy.lockMode = params.lockMode;
        piggy.status = Status.Active;
        piggy.autoRelease = params.autoRelease;
        piggy.unlockAt = params.lockMode == LockMode.Goal ? 0 : params.unlockAt;
        piggy.coolingPeriod = coolingPeriod;
        piggy.createdAt = uint64(block.timestamp);
        piggy.createdBlock = uint64(block.number);
        piggy.target = params.target;
        piggy.name = params.name;
        ownerPiggyIds[msg.sender].push(id);

        emit PiggyCreated(
            id, msg.sender, params.kind, params.lockMode, params.target,
            piggy.unlockAt, coolingPeriod, params.autoRelease, params.name
        );
    }

    /// @notice Deposit USDC; Social contributions are irrevocably for the owner.
    /// @dev Accounting precedes transferFrom. An unlocked auto-release piggy is
    ///      paid and closed after the transfer, in this same transaction.
    function deposit(uint256 id, uint256 amount) external nonReentrant {
        Piggy storage piggy = _activePiggy(id);
        if (amount < minDeposit) revert DepositBelowMinimum(amount, minDeposit);
        if (piggy.kind == Kind.Personal && msg.sender != piggy.owner) {
            revert OnlyPiggyOwner(id);
        }
        if (piggy.emergencyRequestedAt != 0) revert EmergencyPending(id);
        if (
            amount > uint256(type(uint128).max) - piggy.saved
                || amount > uint256(type(uint128).max) - piggy.totalRaised
        ) revert PiggyAmountOverflow(id);

        piggy.saved += uint128(amount);
        piggy.totalRaised += uint128(amount);
        if (contributions[id][msg.sender] == 0) {
            contributors[id].push(msg.sender);
            contributedIds[msg.sender].push(id);
        }
        contributions[id][msg.sender] += amount;

        usdc.safeTransferFrom(msg.sender, address(this), amount);
        emit Deposited(id, msg.sender, amount);
        if (piggy.autoRelease && _isUnlocked(id)) {
            uint256 paid = _payout(id);
            emit Withdrawn(id, piggy.owner, paid, msg.sender);
        }
    }

    /// @notice Withdraw all savings once unlocked, always to the piggy owner.
    /// @dev Anyone can trigger an auto-release piggy; otherwise only its owner.
    ///      Normal withdrawal also clears a pending emergency request.
    function withdraw(uint256 id) external nonReentrant {
        Piggy storage piggy = _activePiggy(id);
        if (piggy.saved == 0) revert EmptyPiggy(id);
        if (!_isUnlocked(id)) revert PiggyLocked(id);
        if (!piggy.autoRelease && msg.sender != piggy.owner) revert OnlyPiggyOwner(id);
        uint256 amount = _payout(id);
        emit Withdrawn(id, piggy.owner, amount, msg.sender);
    }

    /// @notice Close an empty Active piggy without any token transfer.
    function closeEmpty(uint256 id) external {
        Piggy storage piggy = _activePiggy(id);
        _requireOwner(id, piggy);
        if (piggy.saved != 0) revert PiggyNotEmpty(id);
        piggy.status = Status.Closed;
        piggy.emergencyRequestedAt = 0;
        emit PiggyClosed(id);
    }

    /// @notice Begin the fixed cooling period for an early withdrawal.
    /// @dev Only locked, funded Active piggies qualify. Pending requests block deposits.
    function requestEmergencyWithdraw(uint256 id) external {
        Piggy storage piggy = _emergencyPiggy(id);
        if (piggy.emergencyRequestedAt != 0) revert EmergencyPending(id);
        if (block.timestamp > type(uint64).max) revert ClockOverflow();
        piggy.emergencyRequestedAt = uint64(block.timestamp);
        emit EmergencyRequested(id, block.timestamp + uint256(piggy.coolingPeriod));
    }

    /// @notice Cancel a pending emergency request on a still-locked piggy.
    /// @dev If it has unlocked, use withdraw instead; that also clears the request.
    function cancelEmergencyWithdraw(uint256 id) external {
        Piggy storage piggy = _emergencyPiggy(id);
        if (piggy.emergencyRequestedAt == 0) revert NoEmergencyRequest(id);
        piggy.emergencyRequestedAt = 0;
        emit EmergencyCancelled(id);
    }

    /// @notice After cooling, pay all savings to the owner and close the piggy.
    /// @dev If the piggy has unlocked, use normal withdraw instead.
    function confirmEmergencyWithdraw(uint256 id) external nonReentrant {
        Piggy storage piggy = _emergencyPiggy(id);
        uint64 requestedAt = piggy.emergencyRequestedAt;
        if (requestedAt == 0) revert NoEmergencyRequest(id);
        uint256 readyAt = uint256(requestedAt) + uint256(piggy.coolingPeriod);
        if (block.timestamp < readyAt) revert CoolingPeriodNotElapsed(readyAt);
        uint256 amount = _payout(id);
        emit EmergencyConfirmed(id, piggy.owner, amount);
    }

    /// @notice Return all fields of an existing piggy, including closed piggies.
    function getPiggy(uint256 id) external view returns (Piggy memory) {
        return _existingPiggy(id);
    }

    /// @notice Total number of piggies ever created, including closed piggies.
    function piggyCount() external view returns (uint256) {
        return _piggyCount;
    }

    /// @notice Whether an existing Active piggy satisfies its lock conditions.
    /// @dev Closed piggies return false; nonexistent identifiers revert.
    function isUnlocked(uint256 id) external view returns (bool) {
        _existingPiggy(id);
        return _isUnlocked(id);
    }

    /// @notice Lifetime USDC contribution of an address; retained after closure.
    function contributionOf(uint256 id, address contributor) external view returns (uint256) {
        _existingPiggy(id);
        return contributions[id][contributor];
    }

    /// @notice Number of unique contributors, including the owner if they deposited.
    function contributorCount(uint256 id) external view returns (uint256) {
        _existingPiggy(id);
        return contributors[id].length;
    }

    /// @notice Page through contributors and their lifetime contribution amounts.
    /// @dev Limit is capped at 100. Out-of-range offsets and zero limits return empty arrays.
    function getContributors(uint256 id, uint256 offset, uint256 limit)
        external view returns (address[] memory addrs, uint256[] memory amounts)
    {
        _existingPiggy(id);
        uint256 length = contributors[id].length;
        uint256 count;
        if (offset < length) {
            count = limit > MAX_PAGE_SIZE ? MAX_PAGE_SIZE : limit;
            uint256 remaining = length - offset;
            if (count > remaining) count = remaining;
        }
        addrs = new address[](count);
        amounts = new uint256[](count);
        for (uint256 i; i < count; ++i) {
            address contributor = contributors[id][offset + i];
            addrs[i] = contributor;
            amounts[i] = contributions[id][contributor];
        }
    }

    /// @notice Number of piggies created by an address.
    function piggyIdCountOf(address owner) external view returns (uint256) {
        return ownerPiggyIds[owner].length;
    }

    /// @notice Number of unique piggies an address contributed to.
    function contributedIdCountOf(address contributor) external view returns (uint256) {
        return contributedIds[contributor].length;
    }

    /// @notice Page through piggies created by an address, in creation order.
    /// @dev Limit is capped at 100. Out-of-range offsets and zero limits return an empty array.
    function piggyIdsOf(address owner, uint256 offset, uint256 limit)
        external view returns (uint256[] memory)
    {
        return _page(ownerPiggyIds[owner], offset, limit);
    }

    /// @notice Page through piggies an address contributed to, in first-contribution order.
    /// @dev Limit is capped at 100. Out-of-range offsets and zero limits return an empty array.
    function contributedIdsOf(address contributor, uint256 offset, uint256 limit)
        external view returns (uint256[] memory)
    {
        return _page(contributedIds[contributor], offset, limit);
    }

    function _page(uint256[] storage list, uint256 offset, uint256 limit)
        internal view returns (uint256[] memory out)
    {
        uint256 length = list.length;
        uint256 count;
        if (offset < length) {
            count = limit > MAX_PAGE_SIZE ? MAX_PAGE_SIZE : limit;
            uint256 remaining = length - offset;
            if (count > remaining) count = remaining;
        }
        out = new uint256[](count);
        for (uint256 i; i < count; ++i) {
            out[i] = list[offset + i];
        }
    }

    /// @dev Return an existing piggy or revert; zero owner marks an unused identifier.
    function _existingPiggy(uint256 id) internal view returns (Piggy storage piggy) {
        piggy = _piggies[id];
        if (piggy.owner == address(0)) revert PiggyNotFound(id);
    }

    /// @dev Return an existing Active piggy.
    function _activePiggy(uint256 id) internal view returns (Piggy storage piggy) {
        piggy = _existingPiggy(id);
        if (piggy.status != Status.Active) revert PiggyNotActive(id);
    }

    /// @dev Shared owner, Active, nonempty, and currently locked emergency checks.
    function _emergencyPiggy(uint256 id) internal view returns (Piggy storage piggy) {
        piggy = _activePiggy(id);
        _requireOwner(id, piggy);
        if (piggy.saved == 0) revert EmptyPiggy(id);
        if (_isUnlocked(id)) revert PiggyUnlockedUseWithdraw(id);
    }

    /// @dev Require the caller to be this piggy's immutable owner.
    function _requireOwner(uint256 id, Piggy storage piggy) internal view {
        if (msg.sender != piggy.owner) revert OnlyPiggyOwner(id);
    }

    /// @dev Called only after existence checks; closed piggies are never unlocked.
    function _isUnlocked(uint256 id) internal view returns (bool) {
        Piggy storage piggy = _piggies[id];
        if (piggy.status != Status.Active) return false;
        if (piggy.lockMode == LockMode.Goal) return piggy.saved >= piggy.target;
        if (piggy.lockMode == LockMode.Time) return block.timestamp >= piggy.unlockAt;
        return piggy.saved >= piggy.target && block.timestamp >= piggy.unlockAt;
    }

    /// @dev Only invoked from nonReentrant entry points after authorization and
    ///      eligibility checks. Close and clear accounting before transferring.
    function _payout(uint256 id) internal returns (uint256 amount) {
        Piggy storage piggy = _piggies[id];
        amount = piggy.saved;
        piggy.saved = 0;
        piggy.status = Status.Closed;
        piggy.emergencyRequestedAt = 0;
        usdc.safeTransfer(piggy.owner, amount);
    }
}
