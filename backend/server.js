
import express from 'express';
import sql from 'mssql';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const config = {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || 'YourStrong@Passw0rd!',
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_NAME || 'DICRI_DB',
    options: {
        encrypt: false, // For Docker local dev
        trustServerCertificate: true
    }
};

// Initialize DB Schema and Stored Procedures
const initDB = async () => {
    console.log("Attempting to connect to database...");
    const masterConfig = { ...config, database: 'master' };
    
    try {
        // 1. Create Database
        const pool = await sql.connect(masterConfig);
        const result = await pool.request().query(`SELECT name FROM sys.databases WHERE name = '${config.database}'`);
        if (result.recordset.length === 0) {
            console.log("Creating Database...");
            await pool.request().query(`CREATE DATABASE ${config.database}`);
        }
        pool.close();

        // 2. Connect to DICRI_DB
        const dbPool = await sql.connect(config);
        console.log("Connected to Database DICRI_DB");

        // 3. Create Tables
        await dbPool.request().query(`
            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' and xtype='U')
            CREATE TABLE Users (
                id VARCHAR(50) PRIMARY KEY,
                name VARCHAR(100),
                role VARCHAR(50),
                email VARCHAR(100)
            );

            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Expedientes' and xtype='U')
            CREATE TABLE Expedientes (
                id VARCHAR(50) PRIMARY KEY,
                caseNumber VARCHAR(50),
                description TEXT,
                createdAt DATETIME,
                updatedAt DATETIME,
                technicianId VARCHAR(50),
                technicianName VARCHAR(100),
                status VARCHAR(50),
                rejectionReason TEXT,
                indiciosCount INT DEFAULT 0
            );

            IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Indicios' and xtype='U')
            CREATE TABLE Indicios (
                id VARCHAR(50) PRIMARY KEY,
                expedienteId VARCHAR(50),
                description TEXT,
                color VARCHAR(50),
                size VARCHAR(50),
                weight VARCHAR(50),
                location VARCHAR(100),
                registeredBy VARCHAR(100),
                registeredAt DATETIME
            );
        `);

        // 4. Create Stored Procedures
        console.log("Creating Stored Procedures...");
        const procedures = [
            `CREATE OR ALTER PROCEDURE sp_GetUsers AS BEGIN SELECT * FROM Users END`,
            
            `CREATE OR ALTER PROCEDURE sp_GetExpedientes AS BEGIN SELECT * FROM Expedientes ORDER BY updatedAt DESC END`,
            
            `CREATE OR ALTER PROCEDURE sp_GetExpedienteById @id VARCHAR(50) AS BEGIN SELECT * FROM Expedientes WHERE id = @id END`,
            
            `CREATE OR ALTER PROCEDURE sp_CreateExpediente 
                @id VARCHAR(50), @caseNumber VARCHAR(50), @description TEXT, 
                @createdAt DATETIME, @updatedAt DATETIME, @technicianId VARCHAR(50), 
                @technicianName VARCHAR(100), @status VARCHAR(50), @indiciosCount INT
             AS BEGIN 
                INSERT INTO Expedientes (id, caseNumber, description, createdAt, updatedAt, technicianId, technicianName, status, indiciosCount) 
                VALUES (@id, @caseNumber, @description, @createdAt, @updatedAt, @technicianId, @technicianName, @status, @indiciosCount)
             END`,

            `CREATE OR ALTER PROCEDURE sp_UpdateExpediente 
                @id VARCHAR(50), @description TEXT, @updatedAt DATETIME
             AS BEGIN 
                UPDATE Expedientes SET description=@description, updatedAt=@updatedAt WHERE id=@id
             END`,

            `CREATE OR ALTER PROCEDURE sp_UpdateExpedienteStatus 
                @id VARCHAR(50), @status VARCHAR(50), @rejectionReason TEXT = NULL, @updatedAt DATETIME
             AS BEGIN 
                UPDATE Expedientes SET status=@status, rejectionReason=@rejectionReason, updatedAt=@updatedAt WHERE id=@id
             END`,

            `CREATE OR ALTER PROCEDURE sp_GetIndiciosByExpediente @expedienteId VARCHAR(50) AS BEGIN SELECT * FROM Indicios WHERE expedienteId = @expedienteId END`,

            `CREATE OR ALTER PROCEDURE sp_CreateIndicio
                @id VARCHAR(50), @expedienteId VARCHAR(50), @description TEXT, 
                @color VARCHAR(50), @size VARCHAR(50), @weight VARCHAR(50), 
                @location VARCHAR(100), @registeredBy VARCHAR(100), @registeredAt DATETIME
             AS BEGIN
                BEGIN TRANSACTION
                    INSERT INTO Indicios VALUES (@id, @expedienteId, @description, @color, @size, @weight, @location, @registeredBy, @registeredAt);
                    UPDATE Expedientes SET indiciosCount = indiciosCount + 1 WHERE id = @expedienteId;
                COMMIT
             END`,

            `CREATE OR ALTER PROCEDURE sp_DeleteIndicio @id VARCHAR(50) AS BEGIN
                DECLARE @eid VARCHAR(50);
                SELECT @eid = expedienteId FROM Indicios WHERE id = @id;
                
                IF @eid IS NOT NULL
                BEGIN
                    BEGIN TRANSACTION
                        DELETE FROM Indicios WHERE id = @id;
                        UPDATE Expedientes SET indiciosCount = indiciosCount - 1 WHERE id = @eid;
                    COMMIT
                END
             END`
        ];

        for (const proc of procedures) {
            await dbPool.request().query(proc);
        }

        // 5. Seed Users if empty
        const userCount = await dbPool.request().query('SELECT COUNT(*) as count FROM Users');
        if (userCount.recordset[0].count == 0) {
            console.log("Seeding initial users...");
            await dbPool.request().query(`
                INSERT INTO Users VALUES ('u1', 'Juan Pérez', 'Técnico', 'jperez@mp.gob.gt');
                INSERT INTO Users VALUES ('u2', 'Maria González', 'Coordinador', 'mgonzalez@mp.gob.gt');
            `);
        }

        console.log("Database & SPs Initialized Successfully");
        return true;

    } catch (err) {
        console.error("DB Init Error:", err.message);
        throw err;
    }
};

// Retry logic for DB connection
const connectWithRetry = async (retries = 15, delay = 5000) => {
    for (let i = 0; i < retries; i++) {
        try {
            await initDB();
            return;
        } catch (err) {
            console.log(`Database not ready yet. Retrying in ${delay/1000}s... (${i + 1}/${retries})`);
            await new Promise(res => setTimeout(res, delay));
        }
    }
    console.error("Failed to connect to database after multiple attempts.");
    process.exit(1);
};

connectWithRetry();

// --- API ROUTES USING STORED PROCEDURES ---

app.get('/api/users', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().execute('sp_GetUsers');
        res.json(result.recordset);
    } catch (err) { res.status(500).send(err.message); }
});

app.get('/api/expedientes', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request().execute('sp_GetExpedientes');
        res.json(result.recordset);
    } catch (err) { res.status(500).send(err.message); }
});

app.get('/api/expedientes/:id', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('id', sql.VarChar, req.params.id)
            .execute('sp_GetExpedienteById');
        if (result.recordset.length > 0) res.json(result.recordset[0]);
        else res.status(404).send('Not found');
    } catch (err) { res.status(500).send(err.message); }
});

app.post('/api/expedientes', async (req, res) => {
    const d = req.body;
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('id', sql.VarChar, d.id)
            .input('caseNumber', sql.VarChar, d.caseNumber)
            .input('description', sql.Text, d.description)
            .input('createdAt', sql.DateTime, new Date(d.createdAt))
            .input('updatedAt', sql.DateTime, new Date(d.updatedAt))
            .input('technicianId', sql.VarChar, d.technicianId)
            .input('technicianName', sql.VarChar, d.technicianName)
            .input('status', sql.VarChar, d.status)
            .input('indiciosCount', sql.Int, d.indiciosCount || 0)
            .execute('sp_CreateExpediente');
        res.json(d);
    } catch (err) { res.status(500).send(err.message); }
});

app.put('/api/expedientes/:id', async (req, res) => {
    const d = req.body;
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('id', sql.VarChar, req.params.id)
            .input('description', sql.Text, d.description)
            .input('updatedAt', sql.DateTime, new Date())
            .execute('sp_UpdateExpediente');
        res.json(d);
    } catch (err) { res.status(500).send(err.message); }
});

app.patch('/api/expedientes/:id/status', async (req, res) => {
    const { status, rejectionReason } = req.body;
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('id', sql.VarChar, req.params.id)
            .input('status', sql.VarChar, status)
            .input('rejectionReason', sql.Text, rejectionReason || null)
            .input('updatedAt', sql.DateTime, new Date())
            .execute('sp_UpdateExpedienteStatus');
        res.sendStatus(200);
    } catch (err) { res.status(500).send(err.message); }
});

app.get('/api/expedientes/:id/indicios', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        const result = await pool.request()
            .input('expedienteId', sql.VarChar, req.params.id)
            .execute('sp_GetIndiciosByExpediente');
        res.json(result.recordset);
    } catch (err) { res.status(500).send(err.message); }
});

app.post('/api/indicios', async (req, res) => {
    const d = req.body;
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('id', sql.VarChar, d.id)
            .input('expedienteId', sql.VarChar, d.expedienteId)
            .input('description', sql.Text, d.description)
            .input('color', sql.VarChar, d.color)
            .input('size', sql.VarChar, d.size)
            .input('weight', sql.VarChar, d.weight)
            .input('location', sql.VarChar, d.location)
            .input('registeredBy', sql.VarChar, d.registeredBy)
            .input('registeredAt', sql.DateTime, new Date(d.registeredAt))
            .execute('sp_CreateIndicio');
        
        res.json(d);
    } catch (err) { res.status(500).send(err.message); }
});

app.delete('/api/indicios/:id', async (req, res) => {
    try {
        const pool = await sql.connect(config);
        await pool.request()
            .input('id', sql.VarChar, req.params.id)
            .execute('sp_DeleteIndicio');
        res.sendStatus(200);
    } catch (err) { res.status(500).send(err.message); }
});

app.listen(3000, () => console.log('Server running on port 3000'));
