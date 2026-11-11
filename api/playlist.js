export default async function handler(req, res) {
  // Konfigurasi JSONbin lu
  const BIN_ID = '6af2d0e4ffd5d16053b5f885';
  const MASTER_KEY = '$2a$10$rmbMix9olQjEUOlmWFnbC.5k8wsDiqUTRVoxtn7ysNTMxXSPAX70i';
  const URL = `https://api.jsonbin.io/v3/b/${BIN_ID}`;

  // 1. Jika request GET (Ambil daftar lagu untuk User / Player)
  if (req.method === 'GET') {
    try {
      const response = await fetch(URL, {
        method: 'GET',
        headers: {
          'X-Master-Key': MASTER_KEY
        }
      });
      const data = await response.json();
      return res.status(200).json(data.record);
    } catch (error) {
      return res.status(500).json({ error: 'Gagal mengambil data lagu' });
    }
  }

  // 2. Jika request POST (Update/Simpan lagu baru dari Admin)
  if (req.method === 'POST') {
    try {
      const newPlaylist = req.body; // Data lagu baru dari admin

      const response = await fetch(URL, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Master-Key': MASTER_KEY
        },
        body: JSON.stringify(newPlaylist)
      });

      const data = await response.json();
      return res.status(200).json({ success: true, message: 'Playlist berhasil diupdate!', data });
    } catch (error) {
      return res.status(500).json({ error: 'Gagal menyimpan data lagu' });
    }
  }

  // Method selain GET/POST ditolak
  return res.setHeader('Allow', ['GET', 'POST']).status(405).end(`Method ${req.method} Not Allowed`);
        }
