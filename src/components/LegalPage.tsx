interface Section {
  heading: string;
  body: string[];
}

interface LegalContent {
  title: string;
  summary: string;
  sections: Section[];
}

const CONTENT: Record<"privacy" | "terms", LegalContent> = {
  privacy: {
    title: "Kebijakan Privasi",
    summary:
      "InfokanCuaca dapat digunakan tanpa membuat akun. Halaman ini menjelaskan data apa saja yang diproses saat Anda memakai aplikasi.",
    sections: [
      {
        heading: "Tanpa login",
        body: [
          "Anda tidak perlu mendaftar atau masuk untuk melihat cuaca, prakiraan per jam, jadwal kegiatan, peringatan cuaca, dan berita. Login Google hanya diminta bila Anda memilih untuk mengekspor jadwal ke Google Calendar.",
        ],
      },
      {
        heading: "Data cuaca dan lokasi",
        body: [
          "Cuaca saat ini dan prakiraan per jam diambil langsung dari Open-Meteo menggunakan koordinat lokasi yang dipilih. Jika Anda memakai Deteksi Otomatis, alamat IP diproses oleh ipwho.is (dengan cadangan get.geojs.io) untuk memperkirakan kota dan negara.",
          "Koordinat lokasi hanya dikirim ke layanan cuaca tersebut; aplikasi tidak menyimpannya di server kami.",
        ],
      },
      {
        heading: "Berita",
        body: [
          "Berita lokal diambil dari Google News RSS berdasarkan kota dan negara yang dipilih. Permintaan diteruskan melalui fungsi serverless agar dapat diakses browser, lalu tautan diarahkan ke situs penerbit asli.",
        ],
      },
      {
        heading: "Data akun dan database",
        body: [
          "Jika Anda masuk dengan Google, jadwal kegiatan dan aturan peringatan disimpan di database Neon yang terhubung dengan akun Google Anda agar dapat diakses lintas perangkat.",
          "Data hanya dapat diakses melalui API InfokanCuaca yang memverifikasi sesi login Anda. Anda dapat keluar kapan saja atau menghapus data di dalam aplikasi.",
        ],
      },
      {
        heading: "Data di perangkat Anda",
        body: [
          "Jika Anda tidak masuk, jadwal kegiatan, aturan peringatan, dan preferensi tema disimpan di localStorage browser Anda. Preferensi tema selalu disimpan di localStorage.",
          "Anda dapat menghapusnya kapan saja dengan menghapus data situs di browser atau menghapus item di dalam aplikasi.",
        ],
      },
      {
        heading: "Google Calendar (opsional)",
        body: [
          "Jika Anda menekan tombol ekspor, InfokanCuaca meminta akses OAuth dengan cakupan calendar.events. Hanya data acara yang Anda buat (judul, lokasi, waktu, deskripsi, dan pengingat) yang dikirim ke Google Calendar.",
          "Token akses disimpan di localStorage browser Anda agar Anda tidak perlu masuk berulang kali, dan dapat dihapus dengan keluar dari fitur tersebut. Kami tidak menyimpan token atau data acara di server kami.",
        ],
      },
      {
        heading: "Pihak ketiga",
        body: [
          "InfokanCuaca menggunakan login Google dan database Neon untuk autentikasi serta penyimpanan data akun. Layanan pihak ketiga seperti Open-Meteo, Google News, ipwho.is, get.geojs.io, Neon, dan Google Calendar tunduk pada kebijakan privasi masing-masing.",
        ],
      },
    ],
  },
  terms: {
    title: "Ketentuan Layanan",
    summary:
      "Dengan menggunakan InfokanCuaca, Anda menyetujui ketentuan sederhana berikut.",
    sections: [
      {
        heading: "Layanan informasi",
        body: [
          "InfokanCuaca menyediakan informasi cuaca, prakiraan per jam, berita lokal, penilaian risiko kegiatan, dan peringatan cuaca sebagai alat bantu. Aplikasi ini dapat digunakan tanpa akun.",
        ],
      },
      {
        heading: "Akurasi informasi",
        body: [
          "Data cuaca berasal dari Open-Meteo dan berita berasal dari Google News serta penerbit pihak ketiga. Kami tidak menjamin data selalu akurat, lengkap, atau tersedia tanpa gangguan.",
          "Penilaian risiko dan saran kegiatan bersifat perkiraan. Anda tetap bertanggung jawab mengambil keputusan sendiri, termasuk saat merencanakan perjalanan atau kegiatan di luar ruangan.",
        ],
      },
      {
        heading: "Google Calendar",
        body: [
          "Ekspor ke Google Calendar bersifat opsional dan hanya berjalan setelah Anda menekan tombol ekspor serta memberi izin. Penggunaan Google Calendar juga mengikuti ketentuan dan kebijakan Google.",
        ],
      },
      {
        heading: "Penggunaan yang wajar",
        body: [
          "Jangan menyalahgunakan aplikasi untuk mengganggu layanan, membanjiri permintaan secara otomatis, atau melanggar hukum yang berlaku. Kami dapat mengubah atau menghentikan layanan kapan saja.",
        ],
      },
      {
        heading: "Perubahan ketentuan",
        body: [
          "Ketentuan ini dapat diperbarui seiring perubahan fitur. Versi terbaru selalu tersedia di halaman ini. Dengan tetap menggunakan InfokanCuaca setelah pembaruan, Anda dianggap menyetujui ketentuan yang berlaku.",
        ],
      },
    ],
  },
};

export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const content = CONTENT[kind];
  const other =
    kind === "privacy"
      ? { href: "/terms", label: "Ketentuan Layanan" }
      : { href: "/privacy", label: "Kebijakan Privasi" };

  return (
    <article className="rise-in rounded-2xl border border-line bg-surface p-6 sm:p-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-10">
        <header>
          <p className="text-xs font-medium text-accent">InfokanCuaca</p>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            {content.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {content.summary}
          </p>
          <p className="mt-4 text-xs text-muted">
            Terakhir diperbarui: 31 Desember 2026
          </p>
        </header>

        <div className="space-y-6 border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
          {content.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-base font-medium text-ink">
                {section.heading}
              </h2>
              {section.body.map((paragraph) => (
                <p
                  key={paragraph}
                  className="mt-2 text-sm leading-relaxed text-muted"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-sm">
        <a
          href="/"
          className="font-medium text-accent transition-colors duration-150 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Kembali ke InfokanCuaca
        </a>
        <a
          href={other.href}
          className="text-muted transition-colors duration-150 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {other.label}
        </a>
      </div>
    </article>
  );
}
