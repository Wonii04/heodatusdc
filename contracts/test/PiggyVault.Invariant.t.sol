// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {PiggyVault} from "../PiggyVault.sol";
import {MockUSDC, PiggyVaultTestBase} from "./PiggyVault.Base.t.sol";

/// @dev Drives bounded random vault actions from several actors. Reverts are swallowed.
contract PiggyHandler is Test {
    PiggyVault public vault;
    MockUSDC public usdc;
    address[] internal actors;
    uint256 internal constant MAX_IDS = 12;

    constructor(PiggyVault v, MockUSDC u) {
        vault = v;
        usdc = u;
        actors.push(makeAddr("h1"));
        actors.push(makeAddr("h2"));
        actors.push(makeAddr("h3"));
    }

    function _actor(uint256 s) internal view returns (address) {
        return actors[s % actors.length];
    }

    function _id(uint256 s) internal view returns (uint256) {
        uint256 n = vault.piggyCount();
        if (n == 0) return 0;
        return bound(s, 1, n);
    }

    function _ownerOf(uint256 id) internal view returns (address) {
        return vault.getPiggy(id).owner;
    }

    function create(uint256 actorSeed, uint256 kindSeed, uint256 modeSeed, uint256 target, uint256 offset, bool auto_)
        external
    {
        if (vault.piggyCount() >= MAX_IDS) return;
        PiggyVault.CreateParams memory p = PiggyVault.CreateParams({
            name: "p",
            kind: PiggyVault.Kind(kindSeed % 2),
            lockMode: PiggyVault.LockMode(modeSeed % 3),
            target: uint128(bound(target, 1e6, 1e9)),
            unlockAt: uint64(block.timestamp + bound(offset, 1, 60 days)),
            coolingPeriod: 1 days,
            autoRelease: auto_
        });
        vm.prank(_actor(actorSeed));
        vault.createPiggy(p);
    }

    function deposit(uint256 idSeed, uint256 actorSeed, uint256 amount) external {
        uint256 id = _id(idSeed);
        if (id == 0) return;
        amount = bound(amount, 1e6, 2e9);
        address a = _actor(actorSeed);
        usdc.mint(a, amount);
        vm.prank(a);
        usdc.approve(address(vault), type(uint256).max);
        vm.prank(a);
        try vault.deposit(id, amount) {} catch {}
    }

    function withdraw(uint256 idSeed, uint256 actorSeed) external {
        uint256 id = _id(idSeed);
        if (id == 0) return;
        address caller = actorSeed % 2 == 0 ? _ownerOf(id) : _actor(actorSeed);
        vm.prank(caller);
        try vault.withdraw(id) {} catch {}
    }

    function requestEmergency(uint256 idSeed) external {
        uint256 id = _id(idSeed);
        if (id == 0) return;
        vm.prank(_ownerOf(id));
        try vault.requestEmergencyWithdraw(id) {} catch {}
    }

    function cancelEmergency(uint256 idSeed) external {
        uint256 id = _id(idSeed);
        if (id == 0) return;
        vm.prank(_ownerOf(id));
        try vault.cancelEmergencyWithdraw(id) {} catch {}
    }

    function confirmEmergency(uint256 idSeed) external {
        uint256 id = _id(idSeed);
        if (id == 0) return;
        vm.prank(_ownerOf(id));
        try vault.confirmEmergencyWithdraw(id) {} catch {}
    }

    function closeEmpty(uint256 idSeed) external {
        uint256 id = _id(idSeed);
        if (id == 0) return;
        vm.prank(_ownerOf(id));
        try vault.closeEmpty(id) {} catch {}
    }

    function warp(uint256 delta) external {
        vm.warp(block.timestamp + bound(delta, 0, 40 days));
    }
}

contract PiggyVaultInvariantTest is PiggyVaultTestBase {
    PiggyHandler internal handler;

    function setUp() public override {
        super.setUp();
        handler = new PiggyHandler(vault, usdc);
        targetContract(address(handler));
    }

    /// Vault token balance always equals the sum of `saved` across every piggy.
    function invariant_VaultBalanceEqualsSumOfSaved() public view {
        uint256 sum;
        uint256 n = vault.piggyCount();
        for (uint256 i = 1; i <= n; ++i) {
            sum += vault.getPiggy(i).saved;
        }
        assertEq(usdc.balanceOf(address(vault)), sum);
    }

    /// Closed piggies hold nothing and have no pending emergency; saved never exceeds totalRaised.
    function invariant_ClosedPiggiesAreEmptyAndSavedBoundedByRaised() public view {
        uint256 n = vault.piggyCount();
        for (uint256 i = 1; i <= n; ++i) {
            PiggyVault.Piggy memory g = vault.getPiggy(i);
            if (g.status == PiggyVault.Status.Closed) {
                assertEq(g.saved, 0);
                assertEq(g.emergencyRequestedAt, 0);
            }
            assertLe(g.saved, g.totalRaised);
        }
    }
}
