const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const prisma = new PrismaClient();
prisma.$connect()
    .catch(err => {
        console.error('Database connection error:', err);
        process.exit(1);
    });

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-123';

app.use(cors());
app.use(express.json());

// Middleware: Authenticate User
const authenticate = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: No token provided' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (err) {
        res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }
};

// --- AUTH ROUTES ---

// Sign Up
app.post('/api/auth/register', async (req, res) => {
    let { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    email = email.trim().toLowerCase();

    try {
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ error: 'Email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: { email, password: hashedPassword },
        });

        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ token, user: { id: user.id, email: user.email } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Login
app.post('/api/auth/login', async (req, res) => {
    let { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    email = email.trim().toLowerCase();

    try {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            return res.status(400).json({ error: 'Invalid email or password' });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ error: 'Invalid email or password' });
        }

        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, user: { id: user.id, email: user.email } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Me (Check current session)
app.get('/api/auth/me', authenticate, async (req, res) => {
    try {
        const user = await prisma.user.findUnique({ where: { id: req.userId } });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json({ id: user.id, email: user.email });
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// --- SETS CRUD ROUTES ---

// Get all sets for the authenticated user
app.get('/api/sets', authenticate, async (req, res) => {
    try {
        const sets = await prisma.studySet.findMany({
            where: { ownerId: req.userId },
            include: { cards: true },
            orderBy: { updatedAt: 'desc' }
        });
        res.json(sets);
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create a new set
app.post('/api/sets', authenticate, async (req, res) => {
    const { title, description, cards } = req.body;

    try {
        const set = await prisma.studySet.create({
            data: {
                title,
                description,
                ownerId: req.userId,
                cards: {
                    create: cards.map((card, index) => ({
                        term: card.term,
                        definition: card.definition,
                        flagged: card.flagged || false,
                        order: index
                    }))
                }
            },
            include: { cards: true }
        });
        res.status(201).json(set);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update a set
app.put('/api/sets/:id', authenticate, async (req, res) => {
    const { id } = req.params;
    const { title, description, cards } = req.body;

    try {
        const set = await prisma.studySet.findUnique({ where: { id } });
        if (!set || set.ownerId !== req.userId) {
            return res.status(404).json({ error: 'Set not found' });
        }

        const updatedSet = await prisma.studySet.update({
            where: { id },
            data: {
                title,
                description,
                updatedAt: new Date(),
                cards: {
                    deleteMany: {},
                    create: cards.map((card, index) => ({
                        term: card.term,
                        definition: card.definition,
                        flagged: card.flagged || false,
                        order: index
                    }))
                }
            },
            include: { cards: true }
        });
        res.json(updatedSet);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Delete a set
app.delete('/api/sets/:id', authenticate, async (req, res) => {
    const { id } = req.params;

    try {
        const set = await prisma.studySet.findUnique({ where: { id } });
        if (!set || set.ownerId !== req.userId) {
            return res.status(404).json({ error: 'Set not found' });
        }

        await prisma.studySet.delete({ where: { id } });
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// --- SHARING & PERMISSIONS (Phase 2 Groundwork) ---

const crypto = require('crypto');

// Generate/Update share token for a set
app.post('/api/sets/:id/share', authenticate, async (req, res) => {
    const { id } = req.params;
    const { visibility } = req.body; // 'private' | 'shared_link' | 'public'

    try {
        const set = await prisma.studySet.findUnique({ where: { id } });
        if (!set || set.ownerId !== req.userId) {
            return res.status(404).json({ error: 'Set not found' });
        }

        const shareToken = set.shareToken || crypto.randomBytes(8).toString('hex');
        const updatedSet = await prisma.studySet.update({
            where: { id },
            data: { visibility, shareToken }
        });

        res.json(updatedSet);
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get a public/shared set by token (Read-only)
app.get('/api/sets/shared/:token', async (req, res) => {
    const { token } = req.params;

    try {
        const set = await prisma.studySet.findUnique({
            where: { shareToken: token },
            include: { cards: true }
        });

        if (!set || (set.visibility !== 'shared_link' && set.visibility !== 'public')) {
            return res.status(404).json({ error: 'Shared set not found or private' });
        }

        res.json(set);
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Permissions Stub (Ready for future wiring)
app.post('/api/sets/:id/permissions', authenticate, async (req, res) => {
    const { id } = req.params;
    let { email, level } = req.body; // 'view' or 'edit'

    try {
        // 1. Find the set and verify ownership
        const set = await prisma.studySet.findUnique({ where: { id } });
        if (!set || set.ownerId !== req.userId) {
            return res.status(404).json({ error: 'Set not found' });
        }

        // 2. Find the user being granted permission
        if (email) email = email.trim().toLowerCase();

        const grantee = await prisma.user.findUnique({ where: { email } });
        if (!grantee) {
            return res.status(404).json({ error: 'User not found with that email' });
        }

        // 3. Create permission entry (Groundwork)
        const permission = await prisma.setPermission.create({
            data: {
                setId: id,
                granteeUserId: grantee.id,
                level: level || 'view'
            }
        });

        res.status(201).json(permission);
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
