import { db } from "./db";
import fs from "fs";

function render(view: string) {
  const layout = fs.readFileSync("./views/layout/main.html", "utf8");
  return layout.replace("{{content}}", view);
}

Bun.serve({
  port: 3000,
  async fetch(req) {
    const url = new URL(req.url);

    // ==========================================
    // 1. DASHBOARD
    // ==========================================
    if (url.pathname == "/") {
      const [rows]: any = await db.query(
        "SELECT COUNT(*) as total FROM mahasiswa"
      );
      
      let view = fs.readFileSync("./views/dashboard/index.html", "utf8");
      view = view.replace("{{total}}", rows[0].total);

      return new Response(render(view), {
        headers: { "Content-Type": "text/html" }
      });
    }

    // ==========================================
    // 2. CRUD MAHASISWA
    // ==========================================
    // A. Tampil Data Mahasiswa
    if (url.pathname == "/mahasiswa" && req.method === "GET") {
      const [rows]: any = await db.query(
        `SELECT 
          mahasiswa.id, 
          mahasiswa.nama, 
          jurusan.nama_jurusan, 
          mahasiswa.angkatan 
        FROM mahasiswa 
        LEFT JOIN jurusan 
        ON mahasiswa.jurusan_id = jurusan.id`
      );

      let table = "";
      rows.forEach((m: any) => {
        table += `
          <tr>
            <td class="p-2">${m.id}</td>
            <td class="p-2">${m.nama}</td>
            <td class="p-2">${m.nama_jurusan}</td>
            <td class="p-2">${m.angkatan}</td>
            <td class="p-2">
              <a href="/mahasiswa/edit/${m.id}" class="text-blue-500">Edit</a>
              <a href="/mahasiswa/delete/${m.id}" class="text-red-500 ml-2">Delete</a>
            </td>
          </tr>
        `;
      });

      let view = fs.readFileSync("./views/mahasiswa/index.html", "utf8");
      view = view.replace("{{rows}}", table);

      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    // ==========================================
    // B. Tampil Form Tambah Mahasiswa (Dengan Dropdown Jurusan)
    // ==========================================
    if (url.pathname == "/mahasiswa/create" && req.method === "GET") {
      // 1. Ambil daftar jurusan dari database
      const [jurusanRows]: any = await db.query("SELECT * FROM jurusan");
      
      // 2. Buat list <option> untuk dropdown html
      let options = "";
      jurusanRows.forEach((j: any) => {
        options += `<option value="${j.id}">${j.nama_jurusan}</option>`;
      });

      let view = fs.readFileSync("./views/mahasiswa/create.html", "utf8");
      
      // 3. Masukkan pilihan jurusan ke dalam HTML
      view = view.replace("{{jurusan_options}}", options);

      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    // ==========================================
    // C. Proses Simpan Data Baru Mahasiswa
    // ==========================================
    if (url.pathname == "/mahasiswa/store" && req.method === "POST") {
      const formData = await req.formData();
      await db.query(
        "INSERT INTO mahasiswa (nama, jurusan_id, angkatan) VALUES (?, ?, ?)", 
        [formData.get("nama"), formData.get("jurusan_id"), formData.get("angkatan")]
      );
      
      // Setelah simpan, kembalikan ke halaman list mahasiswa
      return Response.redirect("/mahasiswa", 302);
    }

    // D. Tampil Form Edit Mahasiswa
    if (url.pathname.startsWith("/mahasiswa/edit/") && req.method === "GET") {
      const id = url.pathname.split("/")[3];
      const [rows]: any = await db.query("SELECT * FROM mahasiswa WHERE id=?", [id]);
      
      let view = fs.readFileSync("./views/mahasiswa/edit.html", "utf8");
      view = view.replace("{{id}}", rows[0].id)
                 .replace("{{nama}}", rows[0].nama)
                 .replace("{{jurusan_id}}", rows[0].jurusan_id)
                 .replace("{{angkatan}}", rows[0].angkatan);

      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    // E. Proses Simpan Edit Mahasiswa
    if (url.pathname.startsWith("/mahasiswa/update/") && req.method === "POST") {
      const id = url.pathname.split("/")[3];
      const formData = await req.formData();
      
      await db.query(
        "UPDATE mahasiswa SET nama=?, jurusan_id=?, angkatan=? WHERE id=?", 
        [formData.get("nama"), formData.get("jurusan_id"), formData.get("angkatan"), id]
      );
      return Response.redirect("/mahasiswa", 302);
    }

    // F. Proses Hapus Mahasiswa
    if (url.pathname.startsWith("/mahasiswa/delete/")) {
      const id = url.pathname.split("/")[3];
      await db.query("DELETE FROM mahasiswa WHERE id=?", [id]);
      return Response.redirect("/mahasiswa", 302);
    }


    // ==========================================
    // 3. CRUD JURUSAN
    // ==========================================
    // A. Tampil Data Jurusan
    if (url.pathname == "/jurusan" && req.method === "GET") {
      const [rows]: any = await db.query("SELECT * FROM jurusan");

      let table = "";
      rows.forEach((j: any) => {
        table += `
          <tr>
            <td class="p-2">${j.id}</td>
            <td class="p-2">${j.nama_jurusan}</td>
            <td class="p-2">
              <a href="/jurusan/edit/${j.id}" class="text-blue-500">Edit</a>
              <a href="/jurusan/delete/${j.id}" class="text-red-500 ml-2">Delete</a>
            </td>
          </tr>
        `;
      });

      let view = fs.readFileSync("./views/jurusan/index.html", "utf8");
      view = view.replace("{{rows}}", table);

      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    // B. Tampil Form Tambah Jurusan
    if (url.pathname == "/jurusan/create" && req.method === "GET") {
      let view = fs.readFileSync("./views/jurusan/create.html", "utf8");
      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    // C. Proses Simpan Data Baru Jurusan (Rute /store disesuaikan dengan form HTML)
    if (url.pathname == "/jurusan/store" && req.method === "POST") {
      const formData = await req.formData();
      await db.query(
        "INSERT INTO jurusan (nama_jurusan) VALUES (?)", 
        [formData.get("nama_jurusan")]
      );
      return Response.redirect("/jurusan", 302);
    }

    // D. Tampil Form Edit Jurusan
    if (url.pathname.startsWith("/jurusan/edit/") && req.method === "GET") {
      const id = url.pathname.split("/")[3];
      const [rows]: any = await db.query("SELECT * FROM jurusan WHERE id=?", [id]);
      
      let view = fs.readFileSync("./views/jurusan/edit.html", "utf8");
      view = view.replace("{{id}}", rows[0].id)
                 .replace("{{nama_jurusan}}", rows[0].nama_jurusan);

      return new Response(render(view), { headers: { "Content-Type": "text/html" } });
    }

    // E. Proses Simpan Edit Jurusan
    if (url.pathname.startsWith("/jurusan/update/") && req.method === "POST") {
      const id = url.pathname.split("/")[3];
      const formData = await req.formData();
      
      await db.query(
        "UPDATE jurusan SET nama_jurusan=? WHERE id=?", 
        [formData.get("nama_jurusan"), id]
      );
      return Response.redirect("/jurusan", 302);
    }

    // F. Proses Hapus Jurusan
    if (url.pathname.startsWith("/jurusan/delete/")) {
      const id = url.pathname.split("/")[3];
      await db.query("DELETE FROM jurusan WHERE id=?", [id]);
      return Response.redirect("/jurusan", 302);
    }

    // Jika URL tidak dikenali
    return new Response("Not Found");
  }
});