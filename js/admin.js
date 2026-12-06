document.addEventListener("DOMContentLoaded", async () => {
    // 1. Cek Sesi Login Admin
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

    // 2. Fungsi Ambil dan Tampilkan Data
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
            // Potong detik pada waktu (HH:MM:SS -> HH:MM)
            const displayTime = b.booking_time.substring(0, 5);

            let statusClass = 'status-confirmed';
            if (b.status === 'completed') statusClass = 'status-completed';
            if (b.status === 'cancelled') statusClass = 'status-cancelled';
            if (b.status === 'updated') statusClass = 'status-rescheduled';
            
            const hairStyle = b.hair_style ? `<div style="font-size: 0.75rem; color: var(--accent); margin-top: 5px;">Style: ${b.hair_style}</div>` : '';
            
            // Tampilkan tombol Edit & Hapus SELALU
            // Tampilkan tombol Selesai HANYA jika status belum completed atau cancelled
            const actionButtons = `
                <div style="display: flex; gap: 5px; flex-wrap: wrap;">
                    <button class="btn-sm" style="background: #555; color: white;" onclick="openEdit('${b.id}', '${b.customer_name}', '${b.customer_phone}', '${b.booking_date}', '${displayTime}')">Edit</button>
                    <button class="btn-sm" style="background: #f87171; color: white;" onclick="deleteBooking('${b.id}')">Hapus</button>
                    ${(b.status !== 'completed' && b.status !== 'cancelled') ? 
                        `<button class="btn-sm" style="background: #10b981; color: white;" onclick="updateStatus('${b.id}', 'completed')">Selesai</button>` 
                        : ''
                    }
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
                    <td><span class="status-badge ${statusClass}">${b.status}</span></td>
                    <td>${actionButtons}</td>
                </tr>
            `;
        });
    }

    fetchBookings();

    // 3. Logout
    logoutBtn.addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "login.html";
    });

    // 4. Hapus Pesanan
    window.deleteBooking = async (id) => {
        if (!confirm("Yakin ingin menghapus pesanan ini secara permanen?")) return;
        const { error } = await supabaseClient.from("bookings").delete().eq("id", id);
        if (error) {
            alert("Gagal menghapus: " + error.message);
        } else {
            fetchBookings();
        }
    };

    // 5. Update Status (Selesai)
    window.updateStatus = async (id, newStatus) => {
        if (!confirm("Tandai pesanan ini sebagai selesai?")) return;
        const { error } = await supabaseClient.from("bookings").update({ status: newStatus }).eq("id", id);
        if (error) alert("Gagal update status: " + error.message);
        else fetchBookings();
    };

    // 6. Buka Modal Edit
    window.openEdit = (id, name, phone, date, time) => {
        document.getElementById("editId").value = id;
        document.getElementById("editName").value = name;
        document.getElementById("editPhone").value = phone;
        document.getElementById("editDate").value = date;
        document.getElementById("editTime").value = time;
        editModal.style.display = "flex";
    };

    // 7. Simpan Edit / Reschedule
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
            status: "updated"
        }).eq("id", id);

        if (error) {
            if (error.code === "23505") {
                alert("Gagal: Jadwal bentrok dengan pesanan lain.");
            } else {
                alert("Gagal menyimpan: " + error.message);
            }
        } else {
            alert("Pesanan berhasil diperbarui!");
            editModal.style.display = "none";
            fetchBookings();
        }
        
        btn.innerText = "Simpan";
        btn.disabled = false;
    });
});