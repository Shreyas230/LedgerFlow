import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCAo_FsUfYL3WpvUaQymLmyhHN9E0LQhlY',
  authDomain: 'test-project-55b62.firebaseapp.com',
  projectId: 'test-project-55b62',
  storageBucket: 'test-project-55b62.firebasestorage.app',
  messagingSenderId: '652311900042',
  appId: '1:652311900042:web:eafb3ff6c9041cb25be273',
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
