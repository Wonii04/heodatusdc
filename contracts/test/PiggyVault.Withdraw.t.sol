// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {PiggyVault} from "../PiggyVault.sol";
import {PiggyVaultTestBase} from "./PiggyVault.Base.t.sol";

contract PiggyVaultWithdrawTest is PiggyVaultTestBase {
    uint64 internal unlockAt;

    function setUp() public override {
        super.setUp();
        unlockAt = uint64(block.timestamp + 10 days);
    }

    // ---------------- unlock logic ----------------

    function test_Goal_UnlocksAtTarget() public {
        uint256 id = _goal(alice, PERSONAL, 10e6, false);
        assertFalse(vault.isUnlocked(id));
        _deposit(alice, id, 9e6);
        assertFalse(vault.isUnlocked(id));
        _deposit(alice, id, 1e6);
        assertTrue(vault.isUnlocked(id));
    }

    function test_Goal_TimeDoesNotUnlock() public {
        uint256 id = _goal(alice, PERSONAL, 10e6, false);
        _deposit(alice, id, 2e6);
        skip(365 days);
        assertFalse(vault.isUnlocked(id));
    }

    function test_Time_UnlocksAtTimestamp() public {
        uint256 id = _time(alice, PERSONAL, unlockAt, false);
        _deposit(alice, id, 1e6);
        assertFalse(vault.isUnlocked(id));
        vm.warp(unlockAt - 1);
        assertFalse(vault.isUnlocked(id));
        vm.warp(unlockAt);
        assertTrue(vault.isUnlocked(id));
    }

    function test_Dual_RequiresBothConditions() public {
        uint256 id = _dual(alice, PERSONAL, 10e6, unlockAt, false);
        _deposit(alice, id, 10e6);
        assertFalse(vault.isUnlocked(id), "target only");
        vm.warp(unlockAt);
        assertTrue(vault.isUnlocked(id), "both");

        uint256 id2 = _dual(alice, PERSONAL, 10e6, uint64(block.timestamp + 5 days), false);
        _deposit(alice, id2, 4e6);
        vm.warp(block.timestamp + 6 days);
        assertFalse(vault.isUnlocked(id2), "time only");
        _deposit(alice, id2, 6e6);
        assertTrue(vault.isUnlocked(id2), "both after top-up");
    }

    // ---------------- manual withdraw ----------------

    function test_Withdraw_Goal_OwnerGetsFundsAndEmits() public {
        uint256 id = _goal(alice, SOCIAL, 10e6, false);
        _deposit(bob, id, 6e6);
        _deposit(carol, id, 4e6);

        vm.expectEmit(true, true, false, true, address(vault));
        emit PiggyVault.Withdrawn(id, alice, 10e6, alice);
        vm.prank(alice);
        vault.withdraw(id);

        assertEq(usdc.balanceOf(alice), 10e6);
        assertEq(usdc.balanceOf(address(vault)), 0);
        assertEq(_saved(id), 0);
        assertEq(uint8(_status(id)), uint8(PiggyVault.Status.Closed));
        assertFalse(vault.isUnlocked(id));
        // lifetime accounting retained after closure
        assertEq(vault.contributionOf(id, bob), 6e6);
        assertEq(vault.getPiggy(id).totalRaised, 10e6);
    }

    function test_Withdraw_Time_AfterUnlock() public {
        uint256 id = _time(alice, PERSONAL, unlockAt, false);
        _deposit(alice, id, 7e6);
        vm.warp(unlockAt);
        vm.prank(alice);
        vault.withdraw(id);
        assertEq(usdc.balanceOf(alice), 7e6);
    }

    function test_Withdraw_Dual_AfterBoth() public {
        uint256 id = _dual(alice, PERSONAL, 5e6, unlockAt, false);
        _deposit(alice, id, 5e6);
        vm.warp(unlockAt);
        vm.prank(alice);
        vault.withdraw(id);
        assertEq(usdc.balanceOf(alice), 5e6);
    }

    function test_RevertWithdraw_StillLocked() public {
        uint256 g = _goal(alice, PERSONAL, 10e6, false);
        _deposit(alice, g, 5e6);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyLocked.selector, g));
        vault.withdraw(g);

        uint256 t = _time(alice, PERSONAL, unlockAt, false);
        _deposit(alice, t, 5e6);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyLocked.selector, t));
        vault.withdraw(t);

        uint256 d = _dual(alice, PERSONAL, 5e6, unlockAt, false);
        _deposit(alice, d, 5e6);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyLocked.selector, d));
        vault.withdraw(d);
    }

    function test_RevertWithdraw_NonOwnerOnManualPiggy() public {
        uint256 id = _goal(alice, SOCIAL, 5e6, false);
        _deposit(bob, id, 5e6);
        assertTrue(vault.isUnlocked(id));
        vm.prank(bob);
        vm.expectRevert(_err(PiggyVault.OnlyPiggyOwner.selector, id));
        vault.withdraw(id);
        vm.prank(carol);
        vm.expectRevert(_err(PiggyVault.OnlyPiggyOwner.selector, id));
        vault.withdraw(id);
    }

    function test_RevertWithdraw_EmptyPiggy() public {
        uint256 id = _time(alice, PERSONAL, unlockAt, false);
        vm.warp(unlockAt);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.EmptyPiggy.selector, id));
        vault.withdraw(id);
    }

    function test_RevertWithdraw_ClosedPiggy() public {
        uint256 id = _goal(alice, PERSONAL, 5e6, false);
        _deposit(alice, id, 5e6);
        vm.prank(alice);
        vault.withdraw(id);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyNotActive.selector, id));
        vault.withdraw(id);
    }

    function test_RevertWithdraw_PiggyNotFound() public {
        vm.expectRevert(_err(PiggyVault.PiggyNotFound.selector, 5));
        vault.withdraw(5);
    }

    function test_ManualGoal_DepositReachingGoalDoesNotPayOut() public {
        uint256 id = _goal(alice, PERSONAL, 5e6, false);
        _deposit(alice, id, 5e6);
        assertEq(usdc.balanceOf(alice), 0);
        assertEq(_saved(id), 5e6);
        assertEq(uint8(_status(id)), uint8(PiggyVault.Status.Active));
    }

    // ---------------- autoRelease ----------------

    function test_AutoRelease_AnyoneCanTriggerFundsGoToOwner() public {
        uint256 id = _time(alice, SOCIAL, unlockAt, true);
        _deposit(bob, id, 3e6);
        vm.warp(unlockAt);

        vm.expectEmit(true, true, false, true, address(vault));
        emit PiggyVault.Withdrawn(id, alice, 3e6, carol);
        vm.prank(carol);
        vault.withdraw(id);

        assertEq(usdc.balanceOf(alice), 3e6);
        assertEq(usdc.balanceOf(carol), 0);
        assertEq(usdc.balanceOf(bob), 0);
        assertEq(uint8(_status(id)), uint8(PiggyVault.Status.Closed));
    }

    function test_AutoRelease_StillRevertsWhileLocked() public {
        uint256 id = _time(alice, SOCIAL, unlockAt, true);
        _deposit(bob, id, 3e6);
        vm.prank(carol);
        vm.expectRevert(_err(PiggyVault.PiggyLocked.selector, id));
        vault.withdraw(id);
    }

    function test_AutoRelease_GoalReachedByDepositPaysSameTx() public {
        uint256 id = _goal(alice, SOCIAL, 10e6, true);
        _deposit(bob, id, 4e6);
        assertEq(usdc.balanceOf(alice), 0);
        _fund(carol, 6e6);

        vm.expectEmit(true, true, false, true, address(vault));
        emit PiggyVault.Deposited(id, carol, 6e6);
        vm.expectEmit(true, true, false, true, address(vault));
        emit PiggyVault.Withdrawn(id, alice, 10e6, carol);
        vm.prank(carol);
        vault.deposit(id, 6e6);

        assertEq(usdc.balanceOf(alice), 10e6);
        assertEq(usdc.balanceOf(carol), 0);
        assertEq(usdc.balanceOf(address(vault)), 0);
        assertEq(_saved(id), 0);
        assertEq(uint8(_status(id)), uint8(PiggyVault.Status.Closed));
        assertEq(vault.contributionOf(id, carol), 6e6);
    }

    function test_AutoRelease_BelowGoalDepositDoesNotPay() public {
        uint256 id = _goal(alice, SOCIAL, 10e6, true);
        _deposit(bob, id, 9e6);
        assertEq(usdc.balanceOf(alice), 0);
        assertEq(uint8(_status(id)), uint8(PiggyVault.Status.Active));
    }

    function test_AutoRelease_TimeAlreadyElapsedDepositPaysSameTx() public {
        uint256 id = _time(alice, SOCIAL, unlockAt, true);
        vm.warp(unlockAt + 1);
        _deposit(bob, id, 2e6);
        assertEq(usdc.balanceOf(alice), 2e6);
        assertEq(uint8(_status(id)), uint8(PiggyVault.Status.Closed));
    }

    function test_AutoRelease_DualPaysOnlyWhenBothMet() public {
        uint256 id = _dual(alice, SOCIAL, 5e6, unlockAt, true);
        _deposit(bob, id, 5e6); // target met, time not
        assertEq(usdc.balanceOf(alice), 0);
        vm.warp(unlockAt);
        _deposit(carol, id, 1e6); // both met -> pays all 6
        assertEq(usdc.balanceOf(alice), 6e6);
        assertEq(uint8(_status(id)), uint8(PiggyVault.Status.Closed));
    }

    // ---------------- closeEmpty ----------------

    function test_CloseEmpty_OwnerClosesAndEmits() public {
        uint256 id = _goal(alice, PERSONAL, 5e6, false);
        vm.expectEmit(true, false, false, false, address(vault));
        emit PiggyVault.PiggyClosed(id);
        vm.prank(alice);
        vault.closeEmpty(id);
        assertEq(uint8(_status(id)), uint8(PiggyVault.Status.Closed));
    }

    function test_RevertCloseEmpty_NonOwner() public {
        uint256 id = _goal(alice, SOCIAL, 5e6, false);
        vm.prank(bob);
        vm.expectRevert(_err(PiggyVault.OnlyPiggyOwner.selector, id));
        vault.closeEmpty(id);
    }

    function test_RevertCloseEmpty_NotEmpty() public {
        uint256 id = _goal(alice, PERSONAL, 5e6, false);
        _deposit(alice, id, 1e6);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyNotEmpty.selector, id));
        vault.closeEmpty(id);
    }

    function test_RevertCloseEmpty_AlreadyClosed() public {
        uint256 id = _goal(alice, PERSONAL, 5e6, false);
        vm.prank(alice);
        vault.closeEmpty(id);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyNotActive.selector, id));
        vault.closeEmpty(id);
    }

    function test_RevertCloseEmpty_AfterWithdrawStillClosed() public {
        uint256 id = _goal(alice, PERSONAL, 5e6, false);
        _deposit(alice, id, 5e6);
        vm.prank(alice);
        vault.withdraw(id);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyNotActive.selector, id));
        vault.closeEmpty(id);
    }
}
