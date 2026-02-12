import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process'; // Native Node command runner

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());

// Configure temporary storage
const upload = multer({ dest: 'temp_uploads/' });

app.post('/upload-ssh', upload.single('video'), async (req, res) => {
    const file = req.file;
    const { host, username, password, remotePath, filename } = req.body;

    // 1. Validasi
    if (!file || !host || !username || !password || !remotePath) {
        return res.status(400).json({ error: "Missing credentials or file" });
    }

    console.log(`\n--- New Upload Request via System SCP ---`);
    console.log(`Target: ${username}@${host}:${remotePath}`);
    console.log(`File: ${filename}`);

    const localPath = file.path;
    
    // Pastikan remote path diakhiri slash '/'
    let rPath = remotePath.trim();
    if (!rPath.endsWith('/')) rPath += '/';
    
    // 2. Susun Command SCP Asli (Sama seperti manual)
    // -o StrictHostKeyChecking=no : Supaya tidak ditanya "Are you sure?" saat pertama connect
    const command = `sshpass -p '${password}' scp -o StrictHostKeyChecking=no -P 22 "${localPath}" ${username}@${host}:"${rPath}${filename}"`;

    console.log("Executing SCP command...");

    // 3. Jalankan Command
    exec(command, (error, stdout, stderr) => {
        // Hapus file temp apapun yang terjadi
        try { fs.unlinkSync(localPath); } catch(e) {}

        if (error) {
            console.error(`❌ SCP Failed: ${error.message}`);
            console.error(`Stderr: ${stderr}`);
            return res.status(500).json({ 
                error: "Upload Failed. Check Server IP/Password.", 
                details: stderr 
            });
        }

        console.log("✅ SCP Success!");
        res.json({ success: true, message: `Uploaded to ${rPath}${filename}` });
    });
});

app.listen(3001, () => {
    console.log("🚀 System-Native Uploader running on http://localhost:3001");
});