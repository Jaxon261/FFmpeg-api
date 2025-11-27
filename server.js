import express from "express";
import fetch from "node-fetch";
import fs from "fs";
import { exec } from "child_process";
import ffmpegPath from "ffmpeg-static";
import { v4 as uuidv4 } from "uuid";
import path from "path";

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 10000;

app.post("/ffmpeg", async (req, res) => {
    const { url, command, output } = req.body;

    if (!url) {
        return res.status(400).json({ error: "No URL provided" });
    }

    // Generate unique file names to avoid collisions
    const inputFile = path.join("/tmp", `${uuidv4()}.m3u8`);
    const outputFile = path.join("/tmp", output || `${uuidv4()}.mp4`);

    try {
        // Download the video/m3u8 stream
        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to fetch URL");

        const buffer = Buffer.from(await response.arrayBuffer());
        fs.writeFileSync(inputFile, buffer);

        // Build FFmpeg command
        const ffmpegCommand = `${ffmpegPath} -y -i ${inputFile} ${command || "-c copy"} ${outputFile}`;

        exec(ffmpegCommand, (error, stdout, stderr) => {
            // Remove input file after processing
            fs.unlinkSync(inputFile);

            if (error) {
                console.error(stderr);
                return res.status(500).json({ error: stderr });
            }

            // Send the MP4 file as a download
            res.download(outputFile, "video.mp4", (err) => {
                if (err) console.error(err);
                // Remove output file after sending
                fs.unlinkSync(outputFile);
            });
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`FFmpeg API running on port ${PORT}`);
});
