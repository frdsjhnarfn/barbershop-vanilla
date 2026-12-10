document.addEventListener("DOMContentLoaded", async () => {
    // 1. Cek Sesi Login Admin
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) {
        window.location.href = "login.html";
        return;
    }

    // TAMPILKAN KONTEN KARENA LOGIN VALID
    document.getElementById("adminContent").style.display = "block";

    const formService = document.getElementById("formService");
    const formBarber = document.getElementById("formBarber");
    const serviceList = document.getElementById("serviceList");
    const barberList = document.getElementById("barberList");

    // 2. Fungsi Load Data dari Database
    async function loadData() {
        // Load Services
        const { data: services } = await supabaseClient.from("services").select("*").order("name");
        serviceList.innerHTML = "";
        if (services && services.length > 0) {
            services.forEach(s => {
                serviceList.innerHTML += `
                    <div class="data-item" style="display: flex; justify-content: space-between; background: #1a1a1a; padding: 1rem; border-left: 3px solid var(--accent);">
                        <div>
                            <h3 style="font-size: 1rem; margin-bottom: 0.2rem;">${s.name}</h3>
                            <p style="font-size: 0.8rem; color: #888;">Rp ${s.price} • ${s.duration_minutes} menit</p>
                        </div>
                        <button class="btn-delete" style="background: transparent; border: none; color: #f87171; cursor: pointer; font-weight: bold;" onclick="deleteData('services', '${s.id}')">Hapus</button>
                    </div>
                `;
            });
        } else {
            serviceList.innerHTML = `<p style="color: #888; font-size: 0.9rem;">Belum ada layanan.</p>`;
        }

        // Load Barbers
        const { data: barbers } = await supabaseClient.from("barbers").select("*").order("name");
        barberList.innerHTML = "";
        if (barbers && barbers.length > 0) {
            barbers.forEach(b => {
                barberList.innerHTML += `
                    <div class="data-item" style="display: flex; justify-content: space-between; background: #1a1a1a; padding: 1rem; border-left: 3px solid var(--accent);">
                        <div>
                            <h3 style="font-size: 1rem; margin-bottom: 0.2rem;">${b.name}</h3>
                            <p style="font-size: 0.8rem; color: #888;">${b.specialty}</p>
                        </div>
                        <button class="btn-delete" style="background: transparent; border: none; color: #f87171; cursor: pointer; font-weight: bold;" onclick="deleteData('barbers', '${b.id}')">Hapus</button>
                    </div>
                `;
            });
        } else {
            barberList.innerHTML = `<p style="color: #888; font-size: 0.9rem;">Belum ada barber.</p>`;
        }
    }

    loadData(); // Panggil saat halaman dimuat

    // 3. Submit Form Tambah Layanan
    formService.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = formService.querySelector('button[type="submit"]');
        btn.innerText = "Menyimpan...";
        btn.disabled = true;

        const payload = {
            name: document.getElementById("sName").value,
            price: parseInt(document.getElementById("sPrice").value),
            duration_minutes: parseInt(document.getElementById("sDuration").value)
        };

        const { error } = await supabaseClient.from("services").insert([payload]);
        
        if (error) {
            alert("Gagal menambah layanan: " + error.message);
        } else {
            formService.reset();
            loadData(); // Refresh list
        }
        
        btn.innerText = "Tambah Layanan";
        btn.disabled = false;
    });

    // 4. Submit Form Tambah Barber
    formBarber.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = formBarber.querySelector('button[type="submit"]');
        btn.innerText = "Menyimpan...";
        btn.disabled = true;

        const payload = {
            name: document.getElementById("bName").value,
            specialty: document.getElementById("bSpecialty").value
        };

        const { error } = await supabaseClient.from("barbers").insert([payload]);
        
        if (error) {
            alert("Gagal menambah barber: " + error.message);
        } else {
            formBarber.reset();
            loadData(); // Refresh list
        }

        btn.innerText = "Tambah Barber";
        btn.disabled = false;
    });

    // 5. Fungsi Hapus Data
    window.deleteData = async (table, id) => {
        if (!confirm("Apakah Anda yakin ingin menghapus data ini?")) return;
        
        const { error } = await supabaseClient.from(table).delete().eq("id", id);
        if (error) {
            alert("Gagal menghapus (Mungkin data sedang digunakan di pesanan): " + error.message);
        } else {
            loadData(); // Refresh list
        }
    };
});