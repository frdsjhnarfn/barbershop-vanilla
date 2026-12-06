document.addEventListener("DOMContentLoaded", async () => {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) {
        window.location.href = "login.html"; 
        return;
    }

    document.getElementById("adminContent").style.display = "block";

    const tableBody = document.getElementById("bookingsTableBody");
    const logoutBtn = document.getElementById("logoutBtn");
    const editModal = document.getElementById("editModal");
    const editForm = document.getElementById("editForm");

    async function fetchBookings() {
        const { data, error } = await supabaseClient
            .from("bookings")
            .select(`*, barbers (name), services (name, price)`)
            .order("created_at", { ascending: false });

        if (error) {
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:red;">Gagal memuat data.</td></tr>`;
            return;
        }

        if (data.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Belum ada pesanan.</td></tr>`;
            return;
        }

        tableBody.innerHTML = "";
        data.forEach(b => {
            const displayTime = b.booking_time.substring(0, 5);

            let statusClass = 'status-confirmed';
            if (b.status === 'completed') statusClass = 'status-completed';
            if (b.status === 'cancelled') statusClass = 'status-cancelled';
            if (b.status === 'pending_confirmation') statusClass = 'status-rescheduled'; // Kuning
            
            let statusText = b.status.toUpperCase();
            if (b.status === 'pending_confirmation') statusText = 'MENUNGGU KONFIRMASI';

            const hairStyle = b.hair_style ? `<div style="font-size: 0.75rem; color: var(--accent); margin-top: 5px;">Style: ${b.hair_style}</div>` : '';
            
            // Logika Tombol Aksi
            let approveBtn = '';
            let completeBtn = '';

            if (b.status === 'pending_confirmation') {
                // Jika pelanggan baru reschedule, Admin harus konfirmasi
                approveBtn = `<button class="btn-sm" style="background: #3b82f6; color: white;" onclick="updateStatus('${b.id}', 'confirmed')">Setujui</button>`;
            } else if (b.status === 'confirmed') {
                // Jika sudah confirmed, Admin bisa menandai selesai
                completeBtn = `<button class="btn-sm" style="background: #10b981; color: white;" onclick="updateStatus('${b.id}', 'completed')">Selesai</button>`;
            }

            const actionButtons = `
                <div style="display: flex; gap: 5px; flex-wrap: wrap;">
                    ${approveBtn}
                    ${completeBtn}
                    <button class="btn-sm" style="background: #555; color: white;" onclick="openEdit('${b.id}', '${b.customer_name}', '${b.customer_phone}', '${b.booking_date}', '${displayTime}')">Edit</button>
                    <button class="btn-sm" style="background: #f87171; color: white;" onclick="deleteBooking('${b.id}')">Hapus</button>
                </div>
            `;

            tableBody.innerHTML += `
                <tr>
                    <td>
                        <strong>${b.customer_name}</strong><br>
                        <span style="color: #888; font-size: 0.8rem;">${b.customer_phone}</span>
                    </td>
                    <td>
                        ${b.services?.name || '-'}
                        ${hairStyle}
                    </td>
                    <td>${b.barbers?.name || '-'}</td>
                    <td>
                        ${b.booking_date}<br>
                        <span style="color: #888; font-size: 0.8rem;">${displayTime}</span>
                    </td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td>${actionButtons}</td>
                </tr>
            `;
        });
    }

    fetchBookings();

    logoutBtn.addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "login.html";
    });

    window.deleteBooking = async (id) => {
        if (!confirm("Yakin ingin menghapus pesanan ini secara permanen?")) return;
        const { error } = await supabaseClient.from("bookings").delete().eq("id", id);
        if (error) alert("Gagal menghapus: " + error.message);
        else fetchBookings();
    };

    window.updateStatus = async (id, newStatus) => {
        let msg = newStatus === 'completed' ? "Tandai pesanan ini sebagai selesai?" : "Setujui perubahan jadwal (Reschedule) ini?";
        if (!confirm(msg)) return;
        
        const { error } = await supabaseClient.from("bookings").update({ status: newStatus }).eq("id", id);
        if (error) alert("Gagal update status: " + error.message);
        else fetchBookings();
    };

    window.openEdit = (id, name, phone, date, time) => {
        document.getElementById("editId").value = id;
        document.getElementById("editName").value = name;
        document.getElementById("editPhone").value = phone;
        document.getElementById("editDate").value = date;
        document.getElementById("editTime").value = time;
        editModal.style.display = "flex";
    };

    // Jika Admin mengedit langsung dari dashboard, status otomatis menjadi 'confirmed' (dianggap disetujui admin)
    editForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = document.getElementById("editId").value;
        const newDate = document.getElementById("editDate").value;
        const newTime = document.getElementById("editTime").value;

        if (newTime < "09:00" || newTime > "21:00") {
            alert("Jam operasional hanya dari 09:00 hingga 21:00.");
            return;
        }

        const btn = editForm.querySelector('button[type="submit"]');
        btn.innerText = "Menyimpan...";
        btn.disabled = true;

        const { error } = await supabaseClient.from("bookings").update({
            customer_name: document.getElementById("editName").value,
            customer_phone: document.getElementById("editPhone").value,
            booking_date: newDate,
            booking_time: newTime,
            status: "confirmed" // <-- Karena diedit oleh Admin, status langsung confirmed
        }).eq("id", id);

        if (error) {
            if (error.code === "23505") alert("Gagal: Jadwal bentrok dengan pesanan lain.");
            else alert("Gagal menyimpan: " + error.message);
        } else {
            alert("Pesanan berhasil diperbarui!");
            editModal.style.display = "none";
            fetchBookings();
        }
        
        btn.innerText = "Simpan";
        btn.disabled = false;
    });
});