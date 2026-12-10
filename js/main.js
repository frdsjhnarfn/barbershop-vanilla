document.addEventListener("DOMContentLoaded", async () => {
    
    // 1. Efek Fade-In untuk Hero Section
    const heroContent = document.querySelector('.hero-content');
    if (heroContent) {
        heroContent.style.opacity = '0';
        heroContent.style.transform = 'translateY(20px)';
        heroContent.style.transition = 'opacity 1s ease, transform 1s ease';
        
        setTimeout(() => {
            heroContent.style.opacity = '1';
            heroContent.style.transform = 'translateY(0)';
        }, 100);
    }

    // 2. Smooth Scroll untuk tautan anchor
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

    // 3. Ambil Data Layanan (Services) dari Supabase dan Render
    const serviceContainer = document.getElementById("serviceListContainer");
    
    if (serviceContainer) {
        try {
            if (typeof supabaseClient !== 'undefined') {
                // Ambil data layanan, urutkan berdasarkan harga termurah
                const { data: services, error } = await supabaseClient
                    .from("services")
                    .select("*")
                    .order("price", { ascending: true });

                if (error) throw error;

                if (services && services.length > 0) {
                    serviceContainer.innerHTML = ""; // Hapus teks loading
                    
                    // Looping setiap layanan
                    services.forEach((s, index) => {
                        // Format angka menjadi 2 digit (01, 02, dst)
                        const num = String(index + 1).padStart(2, '0');
                        // Format harga ke Rupiah
                        const formattedPrice = new Intl.NumberFormat('id-ID', { 
                            style: 'currency', 
                            currency: 'IDR', 
                            minimumFractionDigits: 0 
                        }).format(s.price);

                        serviceContainer.innerHTML += `
                            <div class="service-item">
                                <div class="service-left">
                                    <span class="num">${num}</span>
                                    <h3>${s.name}</h3>
                                </div>
                                <span class="price">${formattedPrice}</span>
                            </div>
                        `;
                    });
                } else {
                    serviceContainer.innerHTML = `<p style="color: #888;">Belum ada layanan yang tersedia saat ini.</p>`;
                }
            }
        } catch (err) {
            console.error("Gagal mengambil data layanan:", err);
            serviceContainer.innerHTML = `<p style="color: red;">Gagal memuat daftar layanan.</p>`;
        }
    }
});