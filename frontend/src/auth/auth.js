import { auth, db, isFirebaseConfigured } from '../firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { signOut } from 'firebase/auth'
import { setDoc, doc } from 'firebase/firestore'

const TOKEN_KEY = 'ai_agent_token'
const USER_KEY = 'ai_agent_user'
const DEMO_USER = { uid: 'demo-user', email: 'demo@business.com', name: 'Demo Business', dev: true }

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function apiUrl(path) {
  const base = import.meta.env.VITE_API_URL || '/api'
  return `${base}${path}`
}

function toUser(uid, email, name, picture) {
  return { uid, email, name: name || email?.split('@')[0] || 'User', picture }
}

export function setSessionFromToken(token, user) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  }
  return user
}

async function persistProfile(user, extra = {}) {
  if (!db || !user) return
  try {
    await setDoc(doc(db, 'users', user.uid, 'settings', 'default'), {
      business_name: extra.business_name || user.name || '',
      business_type: extra.business_type || '',
      email: user.email || '',
      updated_at: new Date().toISOString(),
    }, { merge: true })
  } catch (e) {
    console.error('persistProfile failed', e)
  }
}

export function subscribeAuth(callback) {
  if (!isFirebaseConfigured || !auth) {
    callback(DEMO_USER)
    return () => {}
  }

  const unsub = onAuthStateChanged(auth, async (user) => {
    if (user) {
      const token = await user.getIdToken()
      callback(setSessionFromToken(token, toUser(user.uid, user.email, user.displayName, user.photoURL)))
    } else {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      callback(null)
    }
  })
  return unsub
}

export async function loginWithGoogle() {
  if (!isFirebaseConfigured || !auth) {
    setSessionFromToken('demo-token', DEMO_USER)
    return DEMO_USER
  }
  const provider = new GoogleAuthProvider()
  const result = await signInWithPopup(auth, provider)
  const token = await result.user.getIdToken()
  const user = toUser(result.user.uid, result.user.email, result.user.displayName, result.user.photoURL)
  await persistProfile(result.user)
  return setSessionFromToken(token, user)
}

export async function loginWithEmail(email, password) {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase not configured. Add your keys to frontend/.env to enable login.')
  }
  const result = await signInWithEmailAndPassword(auth, email.trim(), password)
  const token = await result.user.getIdToken()
  return setSessionFromToken(token, toUser(result.user.uid, result.user.email, result.user.displayName, result.user.photoURL))
}

export async function signupWithEmail({ name, email, password, business_type }) {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase not configured. Add your keys to frontend/.env to enable sign up.')
  }
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password)
  if (name) {
    await updateProfile(result.user, { displayName: name })
  }
  await persistProfile(result.user, { business_name: name, business_type })
  const token = await result.user.getIdToken()
  return setSessionFromToken(token, toUser(result.user.uid, result.user.email, name, null))
}

export async function logout() {
  if (isFirebaseConfigured && auth) {
    await signOut(auth)
  }
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getCachedUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : DEMO_USER
  } catch {
    return DEMO_USER
  }
}

export const GoogleAuthProviderRef = GoogleAuthProvider