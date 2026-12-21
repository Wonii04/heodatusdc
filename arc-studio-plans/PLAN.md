## Implementation Plan: Heo Đất USDC

### Summary
Heo Đất USDC là website Web3 chạy được trên máy tính và điện thoại, giúp bảo vệ USDC bằng điều kiện khóa do chính người dùng đặt. Có hai loại heo đất. Personal Piggy dành cho tiết kiệm cá nhân. Social Piggy cho bạn bè hoặc gia đình cùng góp vào một mục tiêu qua link chia sẻ. Khóa theo mục tiêu, theo ngày, hoặc cả hai. Rút khẩn cấp phải qua thời gian hạ nhiệt. Mọi thứ chạy trên Arc Testnet bằng USDC thử nghiệm, không sinh lãi và không đầu tư.

### Architecture
- Blockchain: Arc Testnet. USDC là token gas nên chỉ có một loại số dư và phí ổn định. Chain ID và địa chỉ USDC lấy từ `@/onchain-facts`, không hardcode.
- Contract: một contract `PiggyVault` giữ USDC của mọi heo đất, mỗi heo có id toàn cục.
  - Tạo heo: `createPiggy(params)` nhận tên, loại (Personal hoặc Social), chế độ khóa (Goal, Time hoặc Dual), `target`, `unlockAt`, thời gian hạ nhiệt và cờ `autoRelease`.
    - Thời gian hạ nhiệt chỉ được chọn 24 giờ, 72 giờ, 7 ngày hoặc 30 ngày.
    - Goal và Dual cần `target > 0`. Time và Dual cần `unlockAt` ở tương lai. Time Lock có thể để `target = 0` để không hiển thị mục tiêu.
  - Điều kiện khóa không thể sửa: contract không có hàm đổi điều kiện khóa. Điều kiện cố định từ lúc tạo, chặt hơn yêu cầu "sau lần nạp đầu tiên". Chủ heo có thể `closeEmpty(id)` một heo còn trống để tạo lại nếu lỡ cấu hình sai.
  - Nạp tiền: `deposit(id, amount)` dùng `transferFrom` USDC.
    - Personal: chỉ chủ heo được nạp. Social: ai cũng được nạp.
    - Có mức nạp tối thiểu đặt qua constructor để tránh spam danh sách thành viên.
    - Contract lưu số tiền từng người đã đóng góp.
  - Điều kiện mở khóa: Goal là `saved >= target`. Time là `now >= unlockAt`. Dual là cả hai điều kiện cùng đúng.
  - Rút khi đã mở khóa: `withdraw(id)` luôn chuyển toàn bộ số dư về ví chủ heo rồi đóng heo.
    - Chế độ thủ công: chỉ chủ heo gọi được.
    - Chế độ tự động (`autoRelease`): ai cũng gọi được vì tiền chỉ về chủ heo. Với Goal Lock, việc nạp làm đủ mục tiêu sẽ tự giải ngân ngay trong cùng giao dịch. Với Time và Dual cần một giao dịch kích hoạt, vì blockchain không tự chạy theo giờ. Trang chi tiết hiện nút "Nhận tiền" và ghi rõ điều này.
  - Rút khẩn cấp: chỉ chủ heo, và chỉ khi heo còn khóa.
    - `requestEmergencyWithdraw(id)` bắt đầu đếm thời gian hạ nhiệt.
    - `cancelEmergencyWithdraw(id)` hủy yêu cầu.
    - `confirmEmergencyWithdraw(id)` chỉ chạy sau khi hết thời gian chờ. Nó rút toàn bộ và đóng heo.
    - Trong thời gian chờ, heo vẫn khóa và không nhận thêm tiền nạp, để người đóng góp không bị bất ngờ.
  - Hàm đọc: `getPiggy`, `isUnlocked`, `getContributors(id, offset, limit)`, `contributionOf`, `piggyIdsOf(owner)`, `contributedIdsOf(address)`, `piggyCount`.
  - Events: `PiggyCreated`, `Deposited`, `Withdrawn`, `EmergencyRequested`, `EmergencyCancelled`, `EmergencyConfirmed`, `PiggyClosed`.
  - An toàn: không có admin, không nâng cấp được, không ai ngoài chủ heo rút được tiền. Dùng `SafeERC20`, `ReentrancyGuard`, đổi trạng thái trước khi chuyển tiền, giới hạn độ dài tên, địa chỉ USDC là immutable.
  - Rủi ro cần nói rõ trên UI: ở Social Piggy, người đóng góp không tự rút lại được. Tiền do người tạo heo quyết định, kể cả khi rút khẩn cấp.
- Frontend: React + Tailwind + wagmi + viem + ConnectKit, thêm `react-router-dom` với `HashRouter` để link chia sẻ chạy được trong preview. Giao diện responsive, mobile trước rồi mở rộng cho desktop. Đọc skill frontend-design trước khi viết UI. UI bằng tiếng Việt, slogan giữ tiếng Anh: "Protect what you earn. Build what you dream."
  - Trang `/` (Home): khi chưa kết nối ví là landing với slogan, 3 giá trị Protect, Save, Together, và nút bắt đầu. Khi đã kết nối là dashboard gồm "Heo của tôi", "Heo tôi đã đóng góp" và nút tạo heo.
  - Trang `/new` (Tạo heo): wizard 4 bước.
    1. Chọn loại heo.
    2. Chọn chế độ khóa và nhập mục tiêu hoặc ngày mở khóa.
    3. Chọn thời gian hạ nhiệt và cách nhận tiền (thủ công hoặc tự động).
    4. Xem lại, kèm cảnh báo rằng điều kiện không thể đổi.
    - Tạo xong thì chuyển sang trang heo, có hộp chia sẻ link và gợi ý nạp lần đầu.
  - Trang `/p/:id` (Chi tiết, công khai): khách không cần ví vẫn xem được đầy đủ.
    - Xem được: tên, chủ heo, mục tiêu và tiến độ, chế độ khóa và đếm ngược mở khóa, danh sách người đóng góp, lịch sử giao dịch (đọc từ events) kèm link explorer, trạng thái rút khẩn cấp.
    - Nút "Đóng góp USDC" yêu cầu kết nối ví.
    - Nạp tiền gồm 2 bước là approve rồi deposit. UI chỉ hiện trạng thái thật từ receipt, không giả lập tiến trình.
    - Chủ heo thấy thêm các nút Rút, Nhận tiền, và bảng điều khiển khẩn cấp (yêu cầu, hủy, xác nhận, đồng hồ đếm ngược).
  - Trạng thái chung: sai mạng thì hiện nút chuyển sang Arc Testnet. Thiếu USDC thì có link tới https://faucet.circle.com. Luôn có badge Testnet và ghi chú "không sinh lãi, không đầu tư, không dùng tiền thật".
- Wallet: ConnectKit với `injected()` đã có trong `src/config.ts`. Hiển thị một số dư USDC 6 decimals qua `@/onchain-money`, không cộng thêm số dư native.

### Files to Create/Modify
1. `contracts/PiggyVault.sol`: contract heo đất (tạo, nạp, rút, khóa, hạ nhiệt, views, events).
2. `src/config.ts`: giữ Arc Testnet, bổ sung cấu hình cho ConnectKit.
3. `src/main.tsx`: bọc app bằng `WagmiProvider`, `QueryClientProvider`, `ConnectKitProvider` và `HashRouter`.
4. `src/lib/piggyVault.ts`: ABI, địa chỉ contract đã deploy, kiểu và enum (loại heo, chế độ khóa, trạng thái).
5. `src/lib/format.ts`: định dạng ngày giờ và đếm ngược, tạo link chia sẻ, rút gọn địa chỉ.
6. `src/hooks/usePiggy.ts`: đọc một heo, `isUnlocked` và danh sách người đóng góp (không cần ví).
7. `src/hooks/usePiggyList.ts`: đọc danh sách heo của tôi và heo tôi đã đóng góp.
8. `src/hooks/usePiggyHistory.ts`: đọc lịch sử từ events của một heo.
9. `src/hooks/useUsdc.ts`: số dư USDC và allowance của ví.
10. `src/hooks/usePiggyActions.ts`: tạo heo, approve + deposit, withdraw, đóng heo trống, các thao tác khẩn cấp, kèm trạng thái chờ ví và chờ xác nhận.
11. `src/pages/Home.tsx`: landing và dashboard.
12. `src/pages/CreatePiggy.tsx`: wizard tạo heo 4 bước.
13. `src/pages/PiggyDetail.tsx`: trang chi tiết công khai.
14. `src/components/TopBar.tsx`: logo, nút kết nối ví, badge Testnet.
15. `src/components/PiggyCard.tsx`: thẻ heo với loại, tiến độ, trạng thái khóa.
16. `src/components/ProgressRing.tsx`: vòng hoặc thanh tiến độ.
17. `src/components/LockBadge.tsx`: nhãn chế độ khóa và đếm ngược.
18. `src/components/create/TypeStep.tsx`, `LockStep.tsx`, `SafetyStep.tsx`, `ReviewStep.tsx`: các bước của wizard.
19. `src/components/ContributeBox.tsx`: ô nhập số tiền, approve + deposit.
20. `src/components/ContributorList.tsx`: danh sách thành viên và số tiền từng người.
21. `src/components/HistoryList.tsx`: lịch sử giao dịch có link explorer.
22. `src/components/OwnerActions.tsx`: Rút, Nhận tiền, Đóng heo trống.
23. `src/components/EmergencyPanel.tsx`: yêu cầu, hủy, xác nhận rút khẩn cấp và đồng hồ hạ nhiệt.
24. `src/components/ShareBox.tsx`: sao chép link chia sẻ.
25. `src/components/TestnetNotice.tsx`: cảnh báo testnet và cảnh báo rủi ro của Social Piggy.
26. `src/components/EmptyState.tsx`: hướng dẫn cho người mới.
27. `src/App.tsx`: định nghĩa routes, xử lý ví chưa kết nối và sai mạng.
28. `src/index.css`: style chung và safe-area (chỉ chỉnh nếu cần).

### Build Sequence
1. Viết `contracts/PiggyVault.sol`. Kiểm tra bảo mật kỹ vì contract giữ tiền của nhiều người và có logic thời gian. Viết test cho các luồng Goal, Time, Dual, tự động và thủ công, rút khẩn cấp (yêu cầu, hủy, xác nhận, chưa hết hạ nhiệt), cùng các lệnh bị từ chối.
2. Deploy lên Arc Testnet với địa chỉ USDC từ `@/onchain-facts`. Lưu địa chỉ và ABI vào `src/lib/piggyVault.ts`.
3. Cài `react-router-dom`, cấu hình providers và `HashRouter` trong `src/config.ts` và `src/main.tsx`.
4. Viết các hooks đọc dữ liệu (`usePiggy`, `usePiggyList`, `usePiggyHistory`, `useUsdc`), chạy được khi chưa có ví.
5. Dựng trang chi tiết công khai `/p/:id` ở chế độ chỉ xem: tiến độ, khóa, người đóng góp, lịch sử, trạng thái khẩn cấp.
6. Dựng wizard tạo heo `/new` và `usePiggyActions`. Sau khi tạo thì chuyển sang trang chi tiết, kèm hộp chia sẻ link.
7. Thêm luồng đóng góp (approve rồi deposit) và các trạng thái ví, mạng, thiếu USDC.
8. Thêm hành động của chủ heo: Rút, Nhận tiền (tự động), Đóng heo trống, và bảng điều khiển rút khẩn cấp.
9. Dựng Home: landing khi chưa có ví, dashboard khi đã kết nối. Thêm EmptyState và các cảnh báo testnet.
10. Thử các luồng trên preview.
    - Goal Lock: tạo, nạp chưa đủ (rút bị khóa), nạp đủ, rút.
    - Time Lock: dùng thời điểm mở khóa chỉ vài phút để thử mở khóa thật.
    - Social: mở link bằng cửa sổ không có ví để xem công khai, rồi đóng góp bằng ví khác.
    - Thời gian hạ nhiệt tối thiểu là 24 giờ nên chỉ kiểm chứng bằng test của contract, không chờ trên preview.
    - Kiểm tra layout ở 375px và ở desktop.

### Done When
- [ ] Contract `PiggyVault` đã deploy lên Arc Testnet, qua kiểm tra bảo mật không còn lỗi nghiêm trọng, và các test về khóa và hạ nhiệt đều pass.
- [ ] Tạo được Personal Piggy và Social Piggy với đủ ba chế độ khóa, thời gian hạ nhiệt chọn từ 24 giờ, 72 giờ, 7 ngày hoặc 30 ngày, và lựa chọn nhận tiền thủ công hoặc tự động.
- [ ] Điều kiện khóa không thể thay đổi sau khi tạo, và wizard cảnh báo điều này trước khi xác nhận.
- [ ] Personal: chỉ chủ heo nạp được. Social: ai kết nối ví cũng nạp được, và số tiền từng người được ghi lại.
- [ ] Rút khi đã mở khóa theo đúng điều kiện của từng chế độ khóa. Chế độ tự động tự giải ngân khi đạt mục tiêu (Goal Lock) hoặc cho ai cũng kích hoạt được sau khi mở khóa (Time và Dual).
- [ ] Rút khẩn cấp: yêu cầu, hủy được, không xác nhận được trước khi hết thời gian chờ, và chỉ chủ heo xác nhận được. Sau khi xác nhận thì rút toàn bộ và đóng heo.
- [ ] Khách chưa kết nối ví vẫn xem được toàn bộ trang `/p/:id` (thông tin, số dư, tiến độ, khóa, thành viên, lịch sử, trạng thái khẩn cấp). Chỉ khi đóng góp mới cần ví.
- [ ] Mỗi heo có link riêng để sao chép và chia sẻ. Mỗi giao dịch có link xem trên explorer.
- [ ] Chỉ hiển thị một số dư USDC (6 decimals), không cộng dồn số dư native.
- [ ] UI dùng tốt ở 375px và trên desktop, có hướng dẫn lấy USDC testnet và cảnh báo rủi ro cho người đóng góp Social Piggy.
- [ ] Chỉ chạy testnet, không có khóa bí mật trong code, và UI ghi rõ không sinh lãi, không đầu tư, không dùng tiền thật.

## Ready to build?
