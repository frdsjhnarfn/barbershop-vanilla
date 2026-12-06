document.addEventListener("DOMContentLoaded", () => {
    const searchForm = document.getElementById("searchForm");
    const resultsContainer = document.getElementById("bookingResults");

    searchForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const phone = document.getElementById("searchPhone").value.trim();
        
        resultsContainer.innerHTML = `<p style="text-align: center; color: #666;">Mencari pesanan...</p>`;

        const { data, error } = await supabaseClient
            .from("bookings")
            .select(`*, barbers (name), services (name)`)
            .eq("customer_phone", phone)
            .order("created_at", { ascending: false });

        if (error) {
            resultsContainer.innerHTML = `<p style="text-align: center; color: red;">Terjadi kesalahan saat mencari.</p>`;
            return;
        }

        if (data.length === 0) {
            resultsContainer.innerHTML = `<div class="booking-card" style="justify-content: center; color: #666;">Tidak ada pesanan ditemukan.</div>`;
            return;
        }

        resultsContainer.innerHTML = "";
        data.forEach(b => {
            const displayTime = b.booking_time.substring(0, 5); // Hilangkan detik

            // Penentuan Warna Badge
            let statusClass = 'status-confirmed';
            if (b.status === 'completed') statusClass = 'status-completed';
            if (b.status === 'cancelled') statusClass = 'status-cancelled';
            if (b.status === 'pending_confirmation') statusClass = 'status-rescheduled'; // Warna kuning/orange
            
            const hairStyle = b.hair_style ? `<span class="style-tag">Style: ${b.hair_style}</span><br>` : '';
            
            // Pelanggan HANYA bisa reschedule/cancel jika status 'confirmed'
            const actionBtns = b.status === 'confirmed' 
                ? `
                  <div style="display: flex; gap: 10px; margin-top: 10px;">
                    <button class="btn-cancel" onclick="cancelBooking('${b.id}')">Batalkan</button>
                    <button class="btn-sm" style="background: #555; color: white;" onclick="openReschedule('${b.id}', '${b.booking_date}', '${displayTime}')">Reschedule</button>
                  </div>
                  ` 
                : '';

            // Teks Status agar lebih ramah dibaca
            let statusText = b.status.toUpperCase();
            if (b.status === 'pending_confirmation') statusText = 'MENUNGGU KONFIRMASI';

            resultsContainer.innerHTML += `
                <div class="booking-card">
                    <div class="booking-info">
                        <h3>${b.services?.name}</h3>
                        ${hairStyle}
                        <p>Barber: <strong>${b.barbers?.name}</strong></p>
                        <p>Jadwal: <strong>${b.booking_date}</strong> pukul ${displayTime}</p>
                    </div>
                    <div class="booking-actions">
                        <span class="status-badge ${statusClass}">${statusText}</span>
                        ${actionBtns}
                    </div>
                </div>
            `;
        });
    });

    window.cancelBooking = async (id) => {
        if (!confirm("Yakin ingin membatalkan pesanan ini?")) return;
        const { error } = await supabaseClient.from("bookings").update({ status: "cancelled" }).eq("id", id);
        if (error) alert("Gagal membatalkan: " + error.message);
        else {
            alert("Pesanan dibatalkan.");
            searchForm.dispatchEvent(new Event('submit'));
        }
    };

    // Update Reschedule: Status diubah menjadi 'pending_confirmation'
    window.openReschedule = async (id, oldDate, oldTime) => {
        const newDate = prompt("Masukkan Tanggal Baru (Format: YYYY-MM-DD):", oldDate);
        if (!newDate) return;

        const newTime = prompt("Masukkan Jam Baru (Format: HH:MM, antara 09:00 - 21:00):", oldTime);
        if (!newTime) return;

        if (newTime < "09:00" || newTime > "21:00") {
            alert("Jam operasional hanya dari 09:00 hingga 21:00.");
            return;
        }

        const { error } = await supabaseClient.from("bookings").update({
            booking_date: newDate,
            booking_time: newTime,
            status: "pending_confirmation" // <-- PERUBAHAN DISINI
        }).eq("id", id);

        if (error) {
            if (error.code === "23505") alert("Gagal: Jadwal bentrok dengan pesanan lain.");
            else alert("Gagal reschedule: " + error.message);
        } else {
            alert("Reschedule Berhasil! Menunggu konfirmasi dari Admin.");
            searchForm.dispatchEvent(new Event('submit'));
        }
    };
});