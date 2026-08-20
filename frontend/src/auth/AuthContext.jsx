import { createContext, useContext, useEffect, useState } from 'react'
import { subscribeAuth, loginWithGoogle, loginWithEmail, signupWithEmail, logout, getCachedUser } from './auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getCachedUser())

  useEffect(() => {
    const unsub = subscribeAuth(setUser)
    return () => unsub && unsub()
  }, [])

  const value = {
    user,
    devMode: !user?.uid || user.dev,
    login: () => loginWithGoogle().then(setUser),
    loginWithEmail: (email, password) => loginWithEmail(email, password).then(setUser),
    signup: (payload) => signupWithEmail(payload).then(setUser),
    logout: () => logout().then(() => setUser(null)),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}