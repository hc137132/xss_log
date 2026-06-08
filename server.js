const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

const logFilePath = path.join(__dirname, 'bbpos_loot_log.txt');


app.use(express.text({ type: '*/*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', '*');
    res.header('Access-Control-Allow-Methods', '*');
    if (req.method === 'OPTIONS') return res.sendStatus(200);
    next();
});

app.get('/view-my-loot', (req, res) => {
    if (fs.existsSync(logFilePath)) {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        fs.createReadStream(logFilePath).pipe(res);
    } else {
        res.send('目前还没有捕获到任何战利品...');
    }
});


app.get('/clear', (req, res) => {
    fs.writeFile(logFilePath, '', (err) => {
        if (err) {
            console.error('清空日志失败:', err);
            return res.status(500).send('清空失败');
        }
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.send('【系统提示】: 历史记录已全部清空！');
    });
});


app.all('*', (req, res) => {
    const time = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });
    
    // 开始人肉拼接标准的 Burp 原始请求头
    let rawRequest = `${req.method} ${req.url} HTTP/1.1\r\n`;
    
    for (const [key, value] of Object.entries(req.headers)) {
        const formattedKey = key.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('-');
        rawRequest += `${formattedKey}: ${value}\r\n`;
    }
    
    rawRequest += `\r\n`;

    if (req.body) {
        if (typeof req.body === 'object') {
            rawRequest += JSON.stringify(req.body, null, 2);
        } else {
            rawRequest += req.body;
        }
    }

    const logContent = `
================================================================================
[request ]
[时间]: ${time}
[Raw Request (Burp 格式)]:\n
${rawRequest}
================================================================================\n`;

    fs.appendFile(logFilePath, logContent, (err) => {
        if (err) console.error('写入日志失败:', err);
    });

    res.send('OK');
});

app.listen(PORT);
