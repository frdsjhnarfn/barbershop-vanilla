document.addEventListener("DOMContentLoaded", async () => {
    // 1. Cek Sesi Login Admin
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) {
        window.location.href = "login.html"; // Tendang ke halaman login
        return;
    }

    // Tampilkan Konten jika login valid
    document.getElementById("adminContent").style.display = "block";

    // Elemen DOM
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
            console.error(error);
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:red;">Gagal memuat data.</td></tr>`;
            return;
        }

        if (data.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Belum ada pesanan.</td></tr>`;
            return;
        }

        tableBody.innerHTML = "";
        data.forEach(b => {
            // Tentukan Class CSS berdasarkan Status
            let statusClass = 'status-confirmed';
            if (b.status === 'completed') statusClass = 'status-completed';
            if (b.status === 'cancelled') statusClass = 'status-cancelled';
            if (b.status === 'updated') statusClass = 'status-rescheduled'; // Warna kuning/orange
            
            const hairStyle = b.hair_style ? `<div style="font-size: 0.75rem; color: var(--accent); margin-top: 5px;">Style: ${b.hair_style}</div>` : '';
            
            // Tombol Aksi (Hapus, Edit, Selesai)
            const actionButtons = `
                <div style="display: flex; gap: 5px; flex-wrap: wrap;">
                    <button class="btn-sm" style="background: #555; color: white;" onclick="openEdit('${b.id}', '${b.customer_name}', '${b.customer_phone}', '${b.booking_date}', '${b.booking_time}')">Edit</button>
                    <button class="btn-sm" style="background: #f87171; color: white;" onclick="deleteBooking('${b.id}')">Hapus</button>
                    ${b.status === 'confirmed' ? `<button class="btn-sm" onclick="updateStatus('${b.id}', 'completed')">Selesai</button>` : ''}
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
                        <span style="color: #888; font-size: 0.8rem;">${b.booking_time}</span>
                    </td>
                    <td><span class="status-badge ${statusClass}">${b.status}</span></td>
                    <td>${actionButtons}</td>
                </tr>
            `;
        });
    }

    // Panggil fungsi fetch saat pertama kali dimuat
    fetchBookings();

    // 3. Fungsi Logout
    logoutBtn.addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        window.location.href = "login.html";
    });

    // 4. Fungsi Hapus Pesanan
    window.deleteBooking = async (id) => {
        if (!confirm("Yakin ingin menghapus pesanan ini secara permanen?")) return;
        const { error } = await supabaseClient.from("bookings").delete().eq("id", id);
        if (error) alert("Gagal menghapus: " + error.message);
        else fetchBookings();
    };

    // 5. Fungsi Ubah Status Menjadi Selesai
    window.updateStatus = async (id, newStatus) => {
        if (!confirm("Tandai pesanan ini sebagai selesai?")) return;
        const { error } = await supabaseClient.from("bookings").update({ status: newStatus }).eq("id", id);
        if (error) alert("Gagal update: " + error.message);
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

    // 7. Simpan Hasil Edit / Reschedule
    editForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = document.getElementById("editId").value;
        const newDate = document.getElementById("editDate").value;
        const newTime = document.getElementById("editTime").value;

        // Validasi jam operasional (09:00 - 21:00)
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
            status: "updated" // Status berubah menjadi 'updated'
        }).eq("id", id);

        if (error) {
            if (error.code === "23505") {
                alert("Gagal: Jadwal bentrok dengan pesanan lain di barber yang sama.");
            } else {
                alert("Gagal menyimpan: " + error.message);
            }
        } else {
            alert("Pesanan berhasil diperbarui (Reschedule)!");
            editModal.style.display = "none";
            fetchBookings();
        }
        
        btn.innerText = "Simpan";
        btn.disabled = false;
    });
});