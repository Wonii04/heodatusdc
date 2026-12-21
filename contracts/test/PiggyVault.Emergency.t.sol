// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {PiggyVault} from "../PiggyVault.sol";
import {PiggyVaultTestBase} from "./PiggyVault.Base.t.sol";

contract PiggyVaultEmergencyTest is PiggyVaultTestBase {
    uint64 internal unlockAt;
    uint256 internal id; // Social, Time-locked, 3-day cooling, funded with 8e6

    function setUp() public override {
        super.setUp();
        unlockAt = uint64(block.timestamp + 60 days);
        PiggyVault.CreateParams memory p = _params("e", SOCIAL, TIME, 0, unlockAt, 3 days, false);
        vm.prank(alice);
        id = vault.createPiggy(p);
        _deposit(bob, id, 5e6);
        _deposit(carol, id, 3e6);
    }

    // ---------------- request ----------------

    function test_Request_SetsTimestampAndEmits() public {
        vm.expectEmit(true, false, false, true, address(vault));
        emit PiggyVault.EmergencyRequested(id, block.timestamp + 3 days);
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        assertEq(vault.getPiggy(id).emergencyRequestedAt, block.timestamp);
    }

    function test_RevertRequest_NonOwner() public {
        vm.prank(bob);
        vm.expectRevert(_err(PiggyVault.OnlyPiggyOwner.selector, id));
        vault.requestEmergencyWithdraw(id);
    }

    function test_RevertRequest_AlreadyPending() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.EmergencyPending.selector, id));
        vault.requestEmergencyWithdraw(id);
    }

    function test_RevertRequest_EmptyPiggy() public {
        uint256 e = _time(alice, PERSONAL, unlockAt, false);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.EmptyPiggy.selector, e));
        vault.requestEmergencyWithdraw(e);
    }

    function test_RevertRequest_AlreadyUnlockedGoal() public {
        uint256 g = _goal(alice, PERSONAL, 5e6, false);
        _deposit(alice, g, 5e6);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyUnlockedUseWithdraw.selector, g));
        vault.requestEmergencyWithdraw(g);
    }

    function test_RevertRequest_AlreadyUnlockedTime() public {
        vm.warp(unlockAt);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyUnlockedUseWithdraw.selector, id));
        vault.requestEmergencyWithdraw(id);
    }

    function test_RevertRequest_ClosedPiggy() public {
        uint256 g = _goal(alice, PERSONAL, 5e6, false);
        _deposit(alice, g, 5e6);
        vm.prank(alice);
        vault.withdraw(g);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyNotActive.selector, g));
        vault.requestEmergencyWithdraw(g);
    }

    // ---------------- cancel ----------------

    function test_Cancel_ClearsRequestAndEmits() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);

        vm.expectEmit(true, false, false, false, address(vault));
        emit PiggyVault.EmergencyCancelled(id);
        vm.prank(alice);
        vault.cancelEmergencyWithdraw(id);
        assertEq(vault.getPiggy(id).emergencyRequestedAt, 0);
    }

    function test_Cancel_ReEnablesDeposits() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        vm.prank(alice);
        vault.cancelEmergencyWithdraw(id);
        _deposit(bob, id, 1e6);
        assertEq(_saved(id), 9e6);
    }

    function test_RevertCancel_NonOwner() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        vm.prank(bob);
        vm.expectRevert(_err(PiggyVault.OnlyPiggyOwner.selector, id));
        vault.cancelEmergencyWithdraw(id);
    }

    function test_RevertCancel_NoRequest() public {
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.NoEmergencyRequest.selector, id));
        vault.cancelEmergencyWithdraw(id);
    }

    function test_RevertCancel_AfterUnlocked() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        vm.warp(unlockAt);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyUnlockedUseWithdraw.selector, id));
        vault.cancelEmergencyWithdraw(id);
    }

    // ---------------- confirm ----------------

    function test_Confirm_AfterCoolingPaysOwnerAndCloses() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        skip(3 days);

        vm.expectEmit(true, true, false, true, address(vault));
        emit PiggyVault.EmergencyConfirmed(id, alice, 8e6);
        vm.prank(alice);
        vault.confirmEmergencyWithdraw(id);

        assertEq(usdc.balanceOf(alice), 8e6);
        assertEq(usdc.balanceOf(address(vault)), 0);
        assertEq(_saved(id), 0);
        assertEq(uint8(_status(id)), uint8(PiggyVault.Status.Closed));
        assertEq(vault.getPiggy(id).emergencyRequestedAt, 0);
    }

    function test_RevertConfirm_CoolingNotElapsed() public {
        uint256 reqAt = block.timestamp;
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        skip(3 days - 1);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.CoolingPeriodNotElapsed.selector, reqAt + 3 days));
        vault.confirmEmergencyWithdraw(id);
        assertEq(usdc.balanceOf(alice), 0);
        assertEq(_saved(id), 8e6);
    }

    function test_RevertConfirm_NonOwner() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        skip(3 days);
        vm.prank(bob);
        vm.expectRevert(_err(PiggyVault.OnlyPiggyOwner.selector, id));
        vault.confirmEmergencyWithdraw(id);
    }

    function test_RevertConfirm_NoRequest() public {
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.NoEmergencyRequest.selector, id));
        vault.confirmEmergencyWithdraw(id);
    }

    function test_RevertConfirm_AfterUnlockedMustUseWithdraw() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        vm.warp(unlockAt);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyUnlockedUseWithdraw.selector, id));
        vault.confirmEmergencyWithdraw(id);
    }

    function test_RevertConfirm_ClosedPiggy() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        skip(3 days);
        vm.prank(alice);
        vault.confirmEmergencyWithdraw(id);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.PiggyNotActive.selector, id));
        vault.confirmEmergencyWithdraw(id);
    }

    // ---------------- pending interplay ----------------

    function test_PendingBlocksDeposits_ForOwnerToo() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        _fund(alice, 1e6);
        vm.prank(alice);
        vm.expectRevert(_err(PiggyVault.EmergencyPending.selector, id));
        vault.deposit(id, 1e6);
    }

    function test_WithdrawClearsPendingRequest() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        vm.warp(unlockAt); // naturally unlocks while request is pending
        vm.prank(alice);
        vault.withdraw(id);

        PiggyVault.Piggy memory g = vault.getPiggy(id);
        assertEq(g.emergencyRequestedAt, 0);
        assertEq(uint8(g.status), uint8(PiggyVault.Status.Closed));
        assertEq(g.saved, 0);
        assertEq(usdc.balanceOf(alice), 8e6);
    }

    function test_AutoReleaseWithdrawClearsPendingRequest() public {
        PiggyVault.CreateParams memory p = _params("a", SOCIAL, TIME, 0, unlockAt, 1 days, true);
        vm.prank(alice);
        uint256 a = vault.createPiggy(p);
        _deposit(bob, a, 2e6);
        vm.prank(alice);
        vault.requestEmergencyWithdraw(a);
        vm.warp(unlockAt);
        vm.prank(dave);
        vault.withdraw(a);
        assertEq(vault.getPiggy(a).emergencyRequestedAt, 0);
        assertEq(usdc.balanceOf(alice), 2e6);
    }

    function test_Emergency_WorksOnGoalAutoReleasePiggy() public {
        uint256 g = _goal(alice, SOCIAL, 50e6, true);
        _deposit(bob, g, 4e6);
        vm.prank(alice);
        vault.requestEmergencyWithdraw(g);
        skip(1 days);
        vm.prank(alice);
        vault.confirmEmergencyWithdraw(g);
        assertEq(usdc.balanceOf(alice), 4e6);
    }

    function test_Request_AgainAfterCancelRestartsClock() public {
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        skip(2 days);
        vm.prank(alice);
        vault.cancelEmergencyWithdraw(id);
        vm.prank(alice);
        vault.requestEmergencyWithdraw(id);
        skip(2 days);
        vm.prank(alice);
        vm.expectRevert();
        vault.confirmEmergencyWithdraw(id);
        skip(1 days);
        vm.prank(alice);
        vault.confirmEmergencyWithdraw(id);
        assertEq(usdc.balanceOf(alice), 8e6);
    }
}
