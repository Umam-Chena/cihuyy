require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Multer configuration untuk upload file
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Hanya file gambar yang diperbolehkan!'));
    }
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Routes

// GET - Ambil semua users
app.get('/api/users', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('id', { ascending: true });
    
    if (error) throw error;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET - Ambil user berdasarkan ID
app.get('/api/users/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.params.id)
      .single();
    
    if (error) throw error;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST - Tambah user baru dengan foto
app.post('/api/users', upload.single('profil'), async (req, res) => {
  try {
    const { nama, email } = req.body;
    let profilUrl = null;

    // Upload foto jika ada
    if (req.file) {
      const fileExt = path.extname(req.file.originalname);
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, req.file.buffer, {
          contentType: req.file.mimetype,
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      profilUrl = publicUrl;
    }

    // Insert user ke database
    const { data, error } = await supabase
      .from('users')
      .insert([{ nama, email, profil: profilUrl }])
      .select();
    
    if (error) throw error;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT - Update user dengan foto
app.put('/api/users/:id', upload.single('profil'), async (req, res) => {
  try {
    const { nama, email, oldProfilUrl } = req.body;
    let profilUrl = oldProfilUrl || null;

    // Upload foto baru jika ada
    if (req.file) {
      // Hapus foto lama jika ada
      if (oldProfilUrl) {
        const oldFilePath = oldProfilUrl.split('/avatars/')[1];
        if (oldFilePath) {
          await supabase.storage
            .from('avatars')
            .remove([`avatars/${oldFilePath}`]);
        }
      }

      // Upload foto baru
      const fileExt = path.extname(req.file.originalname);
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, req.file.buffer, {
          contentType: req.file.mimetype,
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      profilUrl = publicUrl;
    }

    // Update user
    const { data, error } = await supabase
      .from('users')
      .update({ nama, email, profil: profilUrl })
      .eq('id', req.params.id)
      .select();
    
    if (error) throw error;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE - Hapus user dan fotonya
app.delete('/api/users/:id', async (req, res) => {
  try {
    // Ambil data user untuk mendapatkan URL foto
    const { data: userData, error: fetchError } = await supabase
      .from('users')
      .select('profil')
      .eq('id', req.params.id)
      .single();

    if (fetchError) throw fetchError;

    // Hapus foto dari storage jika ada
    if (userData.profil) {
      const filePath = userData.profil.split('/avatars/')[1];
      if (filePath) {
        await supabase.storage
          .from('avatars')
          .remove([`avatars/${filePath}`]);
      }
    }

    // Hapus user dari database
    const { error } = await supabase
      .from('users')
      .delete()
      .eq('id', req.params.id);
    
    if (error) throw error;
    res.json({ success: true, message: 'User dan foto berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});