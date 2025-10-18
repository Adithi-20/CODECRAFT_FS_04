// DOM Elements
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const authContainer = document.getElementById('auth-container');
const chatContainer = document.getElementById('chat-container');
const roomList = document.getElementById('room-list');
const createRoomBtn = document.getElementById('create-room-btn');
const chatBox = document.getElementById('chat-box');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');
const messagesDiv = document.getElementById('messages');
const currentRoomName = document.getElementById('current-room-name');
const logoutBtn = document.getElementById('logout-btn');
const switchAccountBtn = document.getElementById('switch-account-btn');

// API Base URL
const API_URL = 'http://localhost:5000/api';

// Socket
const socket = io('http://localhost:5000');
socket.on('connect', () => {
    console.log('✅ Connected to server with socket ID:', socket.id);
});

socket.on('connect_error', (error) => {
    console.error('❌ Connection error:', error);
});

socket.on('disconnect', () => {
    console.log('⚠️ Disconnected from server');
});

let token = localStorage.getItem('token');
let currentRoom = null;

// Check if user is logged in
if (token) {
    showChat();
}

// Signup
signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('signup-username').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;

    try {
        const response = await fetch(`${API_URL}/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            token = data.token;
            showChat();
        } else {
            alert(data.msg || 'Signup failed');
        }
    } catch (error) {
        console.error('Signup error:', error);
        alert('An error occurred during signup. Please try again.');
    }
});

// Login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            token = data.token;
            showChat();
        } else {
            alert(data.msg || 'Login failed');
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('An error occurred during login. Please try again.');
    }
});

// Logout
logoutBtn.addEventListener('click', () => {
    // Remove token from localStorage
    localStorage.removeItem('token');
    // Reset variables
    token = null;
    currentRoom = null;
    // Show auth container and hide chat container
    authContainer.style.display = 'block';
    chatContainer.style.display = 'none';
    // Clear forms
    loginForm.reset();
    signupForm.reset();
});

// Switch Account
switchAccountBtn.addEventListener('click', () => {
    localStorage.removeItem('token');
    token = null;
    loginForm.reset();
    signupForm.reset();
    alert('Saved login cleared. You can now login with a different account.');
});

function showChat() {
    authContainer.style.display = 'none';
    chatContainer.style.display = 'block';

    // Verify token is valid by making a test request
    fetch(`${API_URL}/chat/rooms`, {
        headers: { 'x-auth-token': token }
    })
        .then(response => {
            if (!response.ok) {
                throw new Error('Token invalid');
            }
            return response.json();
        })
        .then(rooms => {
            loadRooms();
        })
        .catch(error => {
            // Token is invalid, remove it and show login form
            localStorage.removeItem('token');
            token = null;
            authContainer.style.display = 'block';
            chatContainer.style.display = 'none';
        });
}

async function loadRooms() {
    const response = await fetch(`${API_URL}/chat/rooms`, {
        headers: { 'x-auth-token': token }
    });
    const rooms = await response.json();
    roomList.innerHTML = '';
    rooms.forEach(room => {
        const roomDiv = document.createElement('div');
        roomDiv.className = 'room';
        roomDiv.textContent = room.name;
        roomDiv.addEventListener('click', () => joinRoom(room._id, room.name));
        roomList.appendChild(roomDiv);
    });
}

createRoomBtn.addEventListener('click', async () => {
    const roomName = prompt('Enter room name:');
    if (roomName) {
        const response = await fetch(`${API_URL}/chat/room`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-auth-token': token
            },
            body: JSON.stringify({ name: roomName })
        });
        const room = await response.json();
        loadRooms();
    }
});

async function joinRoom(roomId, roomName) {
    const response = await fetch(`${API_URL}/chat/join`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-auth-token': token
        },
        body: JSON.stringify({ roomId })
    });
    const room = await response.json();
    currentRoom = roomId;
    currentRoomName.textContent = roomName;
    chatBox.style.display = 'flex';
    loadMessages(roomId);
    socket.emit('joinRoom', { roomId });
}

async function loadMessages(roomId) {
    const response = await fetch(`${API_URL}/chat/messages/${roomId}`, {
        headers: { 'x-auth-token': token }
    });
    const messages = await response.json();
    messagesDiv.innerHTML = '';
    messages.forEach(message => {
        displayMessage(message);
    });
}

function displayMessage(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message';
    messageDiv.innerHTML = `
    <div class="sender">${message.sender.username}:</div>
    <div class="text">${message.text}</div>
  `;
    messagesDiv.appendChild(messageDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Fixed message form submission
messageForm.addEventListener('submit', async (e) => {
    // Prevent the default form submission behavior
    e.preventDefault();

    const message = messageInput.value.trim();
    if (message && currentRoom) {
        try {
            // Add sending state to the form
            messageForm.classList.add('sending');

            // Get user info from token
            const payload = JSON.parse(atob(token.split('.')[1]));
            const senderId = payload.user.id;

            // Emit the message via socket
            socket.emit('chatMessage', { roomId: currentRoom, message, senderId });

            // Clear the input field
            messageInput.value = '';

            // Focus back on the input field for the next message
            messageInput.focus();
        } catch (error) {
            console.error('Error sending message:', error);

            // Show error message
            const errorDiv = document.createElement('div');
            errorDiv.className = 'message-error';
            errorDiv.textContent = 'Error sending message. Please try again.';
            messageForm.appendChild(errorDiv);

            // Remove error message after 3 seconds
            setTimeout(() => {
                errorDiv.remove();
            }, 3000);
        } finally {
            // Remove sending state
            messageForm.classList.remove('sending');
        }
    }
});

socket.on('message', (message) => {
    if (message.room === currentRoom) {
        displayMessage(message);
    }
});
