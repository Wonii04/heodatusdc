// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {PiggyVault} from "../PiggyVault.sol";

/// @dev Minimal 6-decimal ERC-20 used as USDC stand-in. Open mint for tests.
contract MockUSDC {
    string public name = "Mock USDC";
    string public symbol = "mUSDC";
    uint8 public constant decimals = 6;
    uint256 public totalSupply;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    function mint(address to, uint256 amount) external {
        totalSupply += amount;
        balanceOf[to] += amount;
        emit Transfer(address(0), to, amount);
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        _move(msg.sender, to, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        uint256 a = allowance[from][msg.sender];
        if (a != type(uint256).max) {
            require(a >= amount, "allowance");
            allowance[from][msg.sender] = a - amount;
        }
        _move(from, to, amount);
        return true;
    }

    function _move(address from, address to, uint256 amount) internal {
        require(balanceOf[from] >= amount, "balance");
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        emit Transfer(from, to, amount);
    }
}

abstract contract PiggyVaultTestBase is Test {
    PiggyVault internal vault;
    MockUSDC internal usdc;

    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");
    address internal carol = makeAddr("carol");
    address internal dave = makeAddr("dave");

    uint256 internal constant MIN = 1e6;

    PiggyVault.Kind internal constant PERSONAL = PiggyVault.Kind.Personal;
    PiggyVault.Kind internal constant SOCIAL = PiggyVault.Kind.Social;
    PiggyVault.LockMode internal constant GOAL = PiggyVault.LockMode.Goal;
    PiggyVault.LockMode internal constant TIME = PiggyVault.LockMode.Time;
    PiggyVault.LockMode internal constant DUAL = PiggyVault.LockMode.Dual;

    function setUp() public virtual {
        vm.warp(1_000_000);
        usdc = new MockUSDC();
        vault = new PiggyVault(address(usdc), MIN);
    }

    function _params(
        string memory name,
        PiggyVault.Kind kind,
        PiggyVault.LockMode mode,
        uint128 target,
        uint64 unlockAt,
        uint64 cooling,
        bool auto_
    ) internal pure returns (PiggyVault.CreateParams memory) {
        return PiggyVault.CreateParams({
            name: name,
            kind: kind,
            lockMode: mode,
            target: target,
            unlockAt: unlockAt,
            coolingPeriod: cooling,
            autoRelease: auto_
        });
    }

    function _create(
        address who,
        PiggyVault.Kind kind,
        PiggyVault.LockMode mode,
        uint128 target,
        uint64 unlockAt,
        bool auto_
    ) internal returns (uint256 id) {
        PiggyVault.CreateParams memory p = _params("piggy", kind, mode, target, unlockAt, 1 days, auto_);
        vm.prank(who);
        id = vault.createPiggy(p);
    }

    function _goal(address who, PiggyVault.Kind kind, uint128 target, bool auto_) internal returns (uint256) {
        return _create(who, kind, GOAL, target, 0, auto_);
    }

    function _time(address who, PiggyVault.Kind kind, uint64 unlockAt, bool auto_) internal returns (uint256) {
        return _create(who, kind, TIME, 0, unlockAt, auto_);
    }

    function _dual(address who, PiggyVault.Kind kind, uint128 target, uint64 unlockAt, bool auto_)
        internal
        returns (uint256)
    {
        return _create(who, kind, DUAL, target, unlockAt, auto_);
    }

    function _fund(address who, uint256 amt) internal {
        usdc.mint(who, amt);
        vm.prank(who);
        usdc.approve(address(vault), type(uint256).max);
    }

    function _deposit(address who, uint256 id, uint256 amt) internal {
        _fund(who, amt);
        vm.prank(who);
        vault.deposit(id, amt);
    }

    function _saved(uint256 id) internal view returns (uint256) {
        return vault.getPiggy(id).saved;
    }

    function _status(uint256 id) internal view returns (PiggyVault.Status) {
        return vault.getPiggy(id).status;
    }

    function _str(uint256 n) internal pure returns (string memory) {
        bytes memory b = new bytes(n);
        for (uint256 i; i < n; ++i) b[i] = "a";
        return string(b);
    }

    function _err(bytes4 sel, uint256 v) internal pure returns (bytes memory) {
        return abi.encodeWithSelector(sel, v);
    }
}
