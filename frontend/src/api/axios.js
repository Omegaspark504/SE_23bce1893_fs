import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api', // Make sure this matches your Node.js port!
});

// This intercepts every request and attaches your logged-in token
API.interceptors.request.use((req) => {
  const token = localStorage.getItem('token');
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

// THIS IS THE LINE YOUR APP WAS LOOKING FOR!
export default API;