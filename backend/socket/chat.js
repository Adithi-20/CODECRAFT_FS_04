module.exports = function (io) {
    io.on('connection', (socket) => {
        console.log('New user connected');

        // Join a room
        socket.on('joinRoom', ({ roomId }) => {
            socket.join(roomId);
            console.log(`User joined room ${roomId}`);
        });

        // Listen for chat messages
        socket.on('chatMessage', async ({ roomId, message, senderId }) => {
            try {
                // Save message to database
                const Message = require('../models/Message');
                const newMessage = new Message({
                    room: roomId,
                    sender: senderId,
                    text: message
                });
                await newMessage.save();
                // Populate sender info
                await newMessage.populate('sender', 'username').execPopulate();
                // Emit to room
                io.to(roomId).emit('message', newMessage);
            } catch (err) {
                console.error(err);
            }
        });

        // Disconnect
        socket.on('disconnect', () => {
            console.log('User disconnected');
        });
    });
};
