document.addEventListener("DOMContentLoaded", () => {
    const searchForm = document.getElementById("searchForm");
    const resultsContainer = document.getElementById("bookingResults");

    // 1. Fungsi Pencarian Pesanan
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
            // Tentukan Class CSS berdasarkan Status
            let statusClass = 'status-confirmed';
            if (b.status === 'completed') statusClass = 'status-completed';
            if (b.status === 'cancelled') statusClass = 'status-cancelled';
            if (b.status === 'updated') statusClass = 'status-rescheduled';
            
            const hairStyle = b.hair_style ? `<span class="style-tag">Style: ${b.hair_style}</span><br>` : '';
            
            // Tampilkan tombol Batalkan dan Reschedule HANYA jika status 'confirmed'
            const actionBtns = b.status === 'confirmed' 
                ? `
                  <div style="display: flex; gap: 10px; margin-top: 10px;">
                    <button class="btn-cancel" onclick="cancelBooking('${b.id}')">Batalkan</button>
                    <button class="btn-sm" style="background: #555; color: white;" onclick="openReschedule('${b.id}', '${b.booking_date}', '${b.booking_time}')">Reschedule</button>
                  </div>
                  ` 
                : '';

            resultsContainer.innerHTML += `
                <div class="booking-card">
                    <div class="booking-info">
                        <h3>${b.services?.name}</h3>
                        ${hairStyle}
                        <p>Barber: <strong>${b.barbers?.name}</strong></p>
                        <p>Jadwal: <strong>${b.booking_date}</strong> pukul ${b.booking_time}</p>
                    </div>
                    <div class="booking-actions">
                        <span class="status-badge ${statusClass}">${b.status.toUpperCase()}</span>
                        ${actionBtns}
                    </div>
                </div>
            `;
        });
    });

    // 2. Fitur Batalkan Pesanan
    window.cancelBooking = async (id) => {
        if (!confirm("Yakin ingin membatalkan pesanan ini?")) return;
        
        const { error } = await supabaseClient
            .from("bookings")
            .update({ status: "cancelled" })
            .eq("id", id);

        if (error) {
            alert("Gagal membatalkan: " + error.message);
        } else {
            alert("Pesanan berhasil dibatalkan.");
            searchForm.dispatchEvent(new Event('submit')); // Refresh data
        }
    };

    // 3. Fitur Reschedule (Ubah Jadwal)
    window.openReschedule = async (id, oldDate, oldTime) => {
        // Meminta input tanggal baru
        const newDate = prompt("Masukkan Tanggal Baru (Format: YYYY-MM-DD):", oldDate);
        if (!newDate) return; // Batal jika user klik cancel

        // Meminta input jam baru
        const newTime = prompt("Masukkan Jam Baru (Format: HH:MM, antara 09:00 - 21:00):", oldTime);
        if (!newTime) return;

        // Validasi Jam Operasional
        if (newTime < "09:00" || newTime > "21:00") {
            alert("Jam operasional hanya dari 09:00 hingga 21:00.");
            return;
        }

        // Proses update ke database
        const { error } = await supabaseClient.from("bookings").update({
            booking_date: newDate,
            booking_time: newTime,
            status: "updated" // Status berubah menjadi 'updated' (menandakan reschedule)
        }).eq("id", id);

        if (error) {
            // Tangani jika jadwal baru bentrok dengan pesanan lain
            if (error.code === "23505") {
                alert("Gagal: Jadwal bentrok dengan pesanan lain pada jam tersebut.");
            } else {
                alert("Gagal reschedule: " + error.message);
            }
        } else {
            alert("Reschedule Berhasil! Status pesanan diperbarui.");
            searchForm.dispatchEvent(new Event('submit')); // Refresh data
        }
    };
});