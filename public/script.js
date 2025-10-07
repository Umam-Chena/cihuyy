const API_URL = 'http://localhost:3000/api/users';

// Elements
const userForm = document.getElementById('userForm');
const userTableBody = document.getElementById('userTableBody');
const formTitle = document.getElementById('form-title');
const cancelBtn = document.getElementById('cancelBtn');
const userIdInput = document.getElementById('userId');
const namaInput = document.getElementById('nama');
const emailInput = document.getElementById('email');
const profilInput = document.getElementById('profil');
const oldProfilUrlInput = document.getElementById('oldProfilUrl');
const previewContainer = document.getElementById('previewContainer');
const previewImage = document.getElementById('previewImage');
const removePreviewBtn = document.getElementById('removePreview');
const btnText = document.getElementById('btnText');
const btnLoading = document.getElementById('btnLoading');

// Load users saat halaman dimuat
document.addEventListener('DOMContentLoaded', loadUsers);

// Preview foto saat dipilih
profilInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImage.src = e.target.result;
            previewContainer.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
});

// Hapus preview
removePreviewBtn.addEventListener('click', () => {
    profilInput.value = '';
    previewContainer.style.display = 'none';
    previewImage.src = '';
});

// Form submit
userForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = userForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    btnText.style.display = 'none';
    btnLoading.style.display = 'inline';
    
    const userId = userIdInput.value;
    const formData = new FormData();
    
    formData.append('nama', namaInput.value);
    formData.append('email', emailInput.value);
    
    if (profilInput.files[0]) {
        formData.append('profil', profilInput.files[0]);
    }
    
    if (userId) {
        formData.append('oldProfilUrl', oldProfilUrlInput.value);
        await updateUser(userId, formData);
    } else {
        await createUser(formData);
    }
    
    submitBtn.disabled = false;
    btnText.style.display = 'inline';
    btnLoading.style.display = 'none';
});

// Cancel button
cancelBtn.addEventListener('click', resetForm);

// Load all users
async function loadUsers() {
    try {
        const response = await fetch(API_URL);
        const result = await response.json();
        
        if (result.success) {
            displayUsers(result.data);
        }
    } catch (error) {
        console.error('Error loading users:', error);
        userTableBody.innerHTML = '<tr><td colspan="5" class="loading">Gagal memuat data</td></tr>';
    }
}

// Display users in table
function displayUsers(users) {
    if (users.length === 0) {
        userTableBody.innerHTML = '<tr><td colspan="5" class="loading">Tidak ada data</td></tr>';
        return;
    }
    
    userTableBody.innerHTML = users.map(user => {
        const avatar = user.profil 
            ? `<img src="${user.profil}" alt="${user.nama}" class="avatar" onerror="this.onerror=null; this.outerHTML='<div class=\\'avatar-placeholder\\'>${user.nama.charAt(0).toUpperCase()}</div>';">`
            : `<div class="avatar-placeholder">${user.nama.charAt(0).toUpperCase()}</div>`;
        
        return `
            <tr>
                <td>${user.id}</td>
                <td>${avatar}</td>
                <td>${user.nama}</td>
                <td>${user.email}</td>
                <td class="action-buttons">
                    <button class="btn btn-edit" onclick="editUser(${user.id})">Edit</button>
                    <button class="btn btn-delete" onclick="deleteUser(${user.id})">Hapus</button>
                </td>
            </tr>
        `;
    }).join('');
}

// Create user
async function createUser(formData) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('User berhasil ditambahkan!');
            resetForm();
            loadUsers();
        } else {
            alert('Gagal menambahkan user: ' + result.error);
        }
    } catch (error) {
        console.error('Error creating user:', error);
        alert('Terjadi kesalahan saat menambahkan user');
    }
}

// Edit user
async function editUser(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`);
        const result = await response.json();
        
        if (result.success) {
            const user = result.data;
            userIdInput.value = user.id;
            namaInput.value = user.nama;
            emailInput.value = user.email;
            oldProfilUrlInput.value = user.profil || '';
            
            // Tampilkan preview foto jika ada
            if (user.profil) {
                previewImage.src = user.profil;
                previewContainer.style.display = 'block';
            }
            
            formTitle.textContent = 'Edit User';
            cancelBtn.style.display = 'inline-block';
            
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    } catch (error) {
        console.error('Error loading user:', error);
        alert('Gagal memuat data user');
    }
}

// Update user
async function updateUser(id, formData) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('User berhasil diupdate!');
            resetForm();
            loadUsers();
        } else {
            alert('Gagal mengupdate user: ' + result.error);
        }
    } catch (error) {
        console.error('Error updating user:', error);
        alert('Terjadi kesalahan saat mengupdate user');
    }
}

// Delete user
async function deleteUser(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus user ini? Foto profil juga akan dihapus.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('User dan foto berhasil dihapus!');
            loadUsers();
        } else {
            alert('Gagal menghapus user: ' + result.error);
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        alert('Terjadi kesalahan saat menghapus user');
    }
}

// Reset form
function resetForm() {
    userForm.reset();
    userIdInput.value = '';
    oldProfilUrlInput.value = '';
    formTitle.textContent = 'Tambah User Baru';
    cancelBtn.style.display = 'none';
    previewContainer.style.display = 'none';
    previewImage.src = '';
}