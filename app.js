// =========================================================================
// POS-01: KHỞI TẠO CẤU TRÚC DỮ LIỆU HỆ THỐNG (MOCK DATA & LOCALSTORAGE)
// =========================================================================
const ADMIN_PASS = "admin123"; // Mật khẩu xác thực khi bán ghế VIP
const STORAGE_KEY = "cinema_pos_data_v1";

const movies = [
    { id: "M1", name: "Lật Mặt 8: Vòng Tay Nắng", basePrice: 80000 },
    { id: "M2", name: "Dune: Hành Tinh Cát 2", basePrice: 100000 },
    { id: "M3", name: "Mai (Đạo diễn Trấn Thành)", basePrice: 90000 }
];

// Quy ước mã trạng thái trong mảng 2 chiều:
// 0: Trống (Thường) | 1: Đã bán | 2: VIP (Trống) | 3: Couple (Trống) | 4: Đang chọn
const createDefaultSeatMatrix = () => [
    [0, 0, 0, 1, 1, 0, 0, 0], // Hàng A: Thường (có 2 ghế đã bán sẵn)
    [0, 0, 0, 0, 0, 0, 0, 0], // Hàng B: Thường
    [2, 2, 2, 2, 2, 2, 2, 2], // Hàng C: VIP
    [2, 2, 1, 2, 2, 2, 2, 2], // Hàng D: VIP (có 1 ghế đã bán sẵn)
    [3, 3, 3, 3, 3, 3, 3, 3]  // Hàng E: Couple
];

// Lưu trữ loại ghế gốc (0: Thường, 2: VIP, 3: Couple) để khôi phục khi bỏ chọn ghế (từ 4 về gốc)
const baseSeatTypes = [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [2, 2, 2, 2, 2, 2, 2, 2],
    [2, 2, 2, 2, 2, 2, 2, 2],
    [3, 3, 3, 3, 3, 3, 3, 3]
];

let currentMovieIndex = 0;

// Kiểm tra localStorage: Nếu có thì parse JSON, chưa có thì khởi tạo mặc định
let appState = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
    seatMaps: {
        M1: createDefaultSeatMatrix(),
        M2: createDefaultSeatMatrix(),
        M3: createDefaultSeatMatrix()
    },
    revenues: {
        M1: 0,
        M2: 0,
        M3: 0
    }
};

// =========================================================================
// POS-04: PHÂN LOẠI VÀ ÁP DỤNG BẢNG GIÁ VÉ (SWITCH-CASE)
// =========================================================================
function getTicketInfo(baseTypeCode, basePrice) {
    switch (baseTypeCode) {
        case 2:
            return { typeName: "VIP", price: basePrice * 1.5 };
        case 3:
            return { typeName: "Couple", price: basePrice * 2 };
        case 0:
        default:
            return { typeName: "Thường", price: basePrice * 1 };
    }
}

function formatSeatCode(rowIdx, colIdx) {
    const rowChar = String.fromCharCode(65 + rowIdx); // 0 -> 'A', 1 -> 'B'...
    return `${rowChar}${colIdx + 1}`;
}

function formatVND(amount) {
    return amount.toLocaleString("vi-VN") + " VNĐ";
}

// =========================================================================
// POS-02: RENDER GIAO DIỆN SƠ ĐỒ GHẾ ĐỘNG
// =========================================================================
function renderSeatMap() {
    const seatMapEl = document.getElementById("seatMap");
    const currentMovie = movies[currentMovieIndex];
    const matrix = appState.seatMaps[currentMovie.id];

    seatMapEl.innerHTML = matrix.map((row, rIdx) => {
        const rowChar = String.fromCharCode(65 + rIdx);
        const seatsHTML = row.map((cellStatus, cIdx) => {
            // Dùng toán tử ba ngôi (Ternary) gán class CSS theo trạng thái ghế
            const statusClass = cellStatus === 1 ? "sold"
                : cellStatus === 4 ? "selected"
                    : cellStatus === 2 ? "vip"
                        : cellStatus === 3 ? "couple"
                            : "standard";

            const seatCode = formatSeatCode(rIdx, cIdx);
            return `<div class="seat ${statusClass}" data-row="${rIdx}" data-col="${cIdx}">${seatCode}</div>`;
        }).join("");

        return `
            <div class="seat-row">
                <span class="row-label">${rowChar}</span>
                ${seatsHTML}
            </div>
        `;
    }).join("");

    attachSeatEvents();
}

// =========================================================================
// POS-03: XỬ LÝ TƯƠNG TÁC CHỌN GHẾ & TÍNH TIỀN REAL-TIME (.reduce)
// =========================================================================
function attachSeatEvents() {
    const seatElements = document.querySelectorAll(".seat");
    seatElements.forEach(seatEl => {
        seatEl.addEventListener("click", () => {
            const r = parseInt(seatEl.dataset.row);
            const c = parseInt(seatEl.dataset.col);
            toggleSeatSelection(r, c);
        });
    });
}

function toggleSeatSelection(r, c) {
    const movieId = movies[currentMovieIndex].id;
    const matrix = appState.seatMaps[movieId];
    const currentStatus = matrix[r][c];

    if (currentStatus === 1) return; // Ghế đã bán không được thao tác

    // Nếu đang chọn (4) -> trả về trạng thái gốc (0, 2, hoặc 3). Ngược lại -> đổi thành Đang chọn (4)
    matrix[r][c] = (currentStatus === 4) ? baseSeatTypes[r][c] : 4;

    renderSeatMap();
    updateCartUI();
}

function getSelectedSeats() {
    const currentMovie = movies[currentMovieIndex];
    const matrix = appState.seatMaps[currentMovie.id];
    const selectedList = [];

    for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c] === 4) {
                const baseType = baseSeatTypes[r][c];
                const ticketInfo = getTicketInfo(baseType, currentMovie.basePrice);
                selectedList.push({
                    row: r,
                    col: c,
                    code: formatSeatCode(r, c),
                    baseType: baseType,
                    typeName: ticketInfo.typeName,
                    price: ticketInfo.price
                });
            }
        }
    }
    return selectedList;
}

function updateCartUI() {
    const currentMovie = movies[currentMovieIndex];
    document.getElementById("currentMovieName").textContent = currentMovie.name;
    document.getElementById("basePriceDisplay").textContent = formatVND(currentMovie.basePrice);

    const selectedSeats = getSelectedSeats();
    const cartListEl = document.getElementById("cartList");

    if (selectedSeats.length === 0) {
        cartListEl.innerHTML = `<li class="empty-msg">Chưa có ghế nào được chọn</li>`;
    } else {
        cartListEl.innerHTML = selectedSeats.map(item => `
            <li>
                <span>Ghế <strong>${item.code}</strong> (${item.typeName})</span>
                <span>${formatVND(item.price)}</span>
            </li>
        `).join("");
    }

    // Dùng .reduce() tính tổng tiền các ghế "Đang chọn"
    const totalAmount = selectedSeats.reduce((sum, item) => sum + item.price, 0);
    document.getElementById("totalPrice").textContent = formatVND(totalAmount);
}

// =========================================================================
// POS-05: LUỒNG XÁC NHẬN THANH TOÁN & VALIDATION (TRY...CATCH)
// =========================================================================
function handleCheckout() {
    try {
        const selectedSeats = getSelectedSeats();

        // 1. Chặn thanh toán nếu giỏ hàng rỗng
        if (selectedSeats.length === 0) {
            throw new Error("Giỏ hàng đang trống! Vui lòng chọn ít nhất 1 ghế trước khi thanh toán.");
        }

        // 2. Kiểm tra có ghế VIP (baseType === 2) không -> Bắt buộc nhập pass Admin
        const hasVipSeat = selectedSeats.some(seat => seat.baseType === 2);
        if (hasVipSeat) {
            const inputPass = prompt("Đơn hàng có chứa vé VIP. Vui lòng nhập mật khẩu Admin để xác nhận (Gợi ý: admin123):");
            if (inputPass !== ADMIN_PASS) {
                throw new Error("Sai mật khẩu Admin hoặc đã hủy xác thực! Không thể xuất vé VIP.");
            }
        }

        // 3. Hiển thị hộp thoại Confirm
        const totalAmount = selectedSeats.reduce((sum, item) => sum + item.price, 0);
        const seatCodes = selectedSeats.map(s => s.code).join(", ");
        const isConfirmed = confirm(
            `XÁC NHẬN XUẤT VÉ:\n` +
            `- Phim: ${movies[currentMovieIndex].name}\n` +
            `- Danh sách ghế: ${seatCodes}\n` +
            `- Tổng tiền: ${formatVND(totalAmount)}\n\n` +
            `Nhấn OK để hoàn tất thanh toán.`
        );

        if (!isConfirmed) return;

        // 4. Đổi trạng thái ghế từ "Đang chọn" (4) -> "Đã bán" (1) & Cộng doanh thu
        const movieId = movies[currentMovieIndex].id;
        const matrix = appState.seatMaps[movieId];

        selectedSeats.forEach(seat => {
            matrix[seat.row][seat.col] = 1;
        });

        appState.revenues[movieId] += totalAmount;

        // 5. Lưu dữ liệu xuống localStorage (POS-08) & Cập nhật toàn bộ UI + Biểu đồ (POS-07)
        saveData();
        renderSeatMap();
        updateCartUI();
        renderRevenueChart();

        alert("Thanh toán và xuất vé thành công!");

    } catch (error) {
        console.error("[POS Validation Error]:", error.message);
        alert(error.message);
    }
}

// =========================================================================
// POS-06: THUẬT TOÁN NÂNG CAO "AUTO-PICK" - TÌM N GHẾ LIỀN KỀ CÙNG HÀNG
// =========================================================================
function findAdjacentSeats(matrix, n) {
    for (let r = 0; r < matrix.length; r++) {
        let consecutiveSeats = [];
        for (let c = 0; c < matrix[r].length; c++) {
            // Ghế hợp lệ để chọn là ghế chưa bán (1) và chưa bị chọn (4) -> tức là mã 0, 2, 3
            if (matrix[r][c] !== 1 && matrix[r][c] !== 4) {
                consecutiveSeats.push({ row: r, col: c });
                if (consecutiveSeats.length === n) {
                    return consecutiveSeats; // Tìm thấy đủ N ghế liền kề trên hàng r
                }
            } else {
                consecutiveSeats = []; // Gặp ghế đã bán -> Reset bộ đếm chuỗi liền kề
            }
        }
    }
    return null; // Không tìm thấy cụm ghế nào thỏa mãn
}

function handleAutoPick() {
    const count = parseInt(document.getElementById("seatCountInput").value);
    if (isNaN(count) || count < 1 || count > 8) {
        alert("Vui lòng nhập số lượng ghế hợp lệ (từ 1 đến 8).");
        return;
    }

    const movieId = movies[currentMovieIndex].id;
    const matrix = appState.seatMaps[movieId];

    // Xóa các ghế đang chọn cũ trước khi auto-pick mới để tránh chồng chéo
    for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c] === 4) matrix[r][c] = baseSeatTypes[r][c];
        }
    }

    const foundSeats = findAdjacentSeats(matrix, count);
    if (!foundSeats) {
        alert(`Rất tiếc! Không còn ${count} ghế trống nào nằm liền kề nhau trên cùng một hàng.`);
        renderSeatMap();
        updateCartUI();
        return;
    }

    // Đánh dấu các ghế tìm được sang trạng thái "Đang chọn" (4) -> tự động bôi đen trên UI
    foundSeats.forEach(pos => {
        matrix[pos.row][pos.col] = 4;
    });

    renderSeatMap();
    updateCartUI();
}

// =========================================================================
// POS-07: ĐỒ HỌA HTML5 CANVAS - BIỂU ĐỒ CỘT DOANH THU THỜI GIAN THỰC
// =========================================================================
function renderRevenueChart() {
    const canvas = document.getElementById("revenueChart");
    const ctx = canvas.getContext("2d");

    // Xóa toàn bộ khung vẽ cũ trước khi vẽ lại
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const dataValues = movies.map(m => appState.revenues[m.id] || 0);
    const labels = ["Lật Mặt 8", "Dune 2", "Mai"];
    const barColors = ["#3b82f6", "#10b981", "#f59e0b"];

    // Tính giá trị trần (tối thiểu 500,000đ để biểu đồ cân đối khi doanh thu còn thấp)
    const maxVal = Math.max(...dataValues, 500000);

    const paddingLeft = 65;
    const paddingBottom = 35;
    const paddingTop = 25;
    const chartHeight = canvas.height - paddingTop - paddingBottom;
    const chartWidth = canvas.width - paddingLeft - 20;

    // 1. Vẽ trục tọa độ (Trục Y & Trục X)
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(paddingLeft, paddingTop);
    ctx.lineTo(paddingLeft, canvas.height - paddingBottom);
    ctx.lineTo(canvas.width - 15, canvas.height - paddingBottom);
    ctx.stroke();

    // 2. Vẽ vạch chia trục Y (0%, 50%, 100% của maxVal)
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px Segoe UI";
    ctx.textAlign = "right";
    [0, 0.5, 1].forEach(ratio => {
        const yPos = (canvas.height - paddingBottom) - (chartHeight * ratio);
        const labelVal = Math.round((maxVal * ratio) / 1000) + "k";
        ctx.fillText(labelVal, paddingLeft - 8, yPos + 4);
    });

    // 3. Vẽ từng cột doanh thu
    const barWidth = 55;
    const gap = (chartWidth - barWidth * dataValues.length) / (dataValues.length + 1);

    dataValues.forEach((val, idx) => {
        const barHeight = (val / maxVal) * chartHeight;
        const x = paddingLeft + gap + idx * (barWidth + gap);
        const y = (canvas.height - paddingBottom) - barHeight;

        // Vẽ thân cột
        ctx.fillStyle = barColors[idx];
        ctx.fillRect(x, y, barWidth, barHeight);

        // Hiển thị số tiền cụ thể trên đỉnh cột
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        ctx.font = "bold 11px Segoe UI";
        ctx.fillText((val / 1000).toLocaleString("vi-VN") + "k", x + barWidth / 2, y - 6);

        // Hiển thị tên phim dưới trục X
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "12px Segoe UI";
        ctx.fillText(labels[idx], x + barWidth / 2, canvas.height - 12);
    });
}

// =========================================================================
// POS-08: WEB STORAGE API & JSON (LƯU TRỮ DỮ LIỆU)
// =========================================================================
function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

// =========================================================================
// KHỞI CHẠY ỨNG DỤNG & GẮN SỰ KIỆN ĐIỀU KHIỂN CHUNG
// =========================================================================
function initApp() {
    const movieSelect = document.getElementById("movieSelect");
    movieSelect.innerHTML = movies.map((m, idx) =>
        `<option value="${idx}">${m.name} (${formatVND(m.basePrice)})</option>`
    ).join("");

    movieSelect.addEventListener("change", (e) => {
        currentMovieIndex = parseInt(e.target.value);
        renderSeatMap();
        updateCartUI();
    });

    document.getElementById("checkoutBtn").addEventListener("click", handleCheckout);
    document.getElementById("autoPickBtn").addEventListener("click", handleAutoPick);

    document.getElementById("resetDataBtn").addEventListener("click", () => {
        if (confirm("Xóa toàn bộ lịch sử bán vé và doanh thu trong LocalStorage?")) {
            localStorage.removeItem(STORAGE_KEY);
            location.reload();
        }
    });

    // Render lần đầu khi tải trang (tự động khôi phục dữ liệu từ localStorage nếu có)
    renderSeatMap();
    updateCartUI();
    renderRevenueChart();
}

initApp();