const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Room = require('../models/Room');
const Message = require('../models/Message');

// Create a room
router.post('/room', auth, async (req, res) => {
    const { name } = req.body;
    try {
        const room = new Room({ name, users: [req.user.id] });
        await room.save();
        res.json(room);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// Get all rooms
router.get('/rooms', auth, async (req, res) => {
    try {
        const rooms = await Room.find();
        res.json(rooms);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// Join a room
router.post('/join', auth, async (req, res) => {
    const { roomId } = req.body;
    try {
        const room = await Room.findById(roomId);
        if (!room) {
            return res.status(404).json({ msg: 'Room not found' });
        }
        if (!room.users.includes(req.user.id)) {
            room.users.push(req.user.id);
            await room.save();
        }
        res.json(room);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// Get messages for a room
router.get('/messages/:roomId', auth, async (req, res) => {
    try {
        const messages = await Message.find({ room: req.params.roomId }).populate('sender', 'username');
        res.json(messages);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

module.exports = router;
