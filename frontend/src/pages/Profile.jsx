import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/useAuthStore'
import api from '../api/axios'
import toast from 'react-hot-toast'
import { motion } from 'framer-motion'
import { User, Mail, AtSign, Shield, LogOut, ChevronRight } from 'lucide-react'

export default function Profile() {
  const { user, setUser, logout } = useAuthStore()
  const [fullName, setFullName] = useState(user?.fullName || '')
  const [loading, setLoading] = useState(false)
  const [wallet, setWallet] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/api/wallet/me')
      .then(res => setWallet(res.data.data))
      .catch(() => {})
  }, [])

  const handleUpdate = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await api.put('/api/users/me', { fullName })
      setUser(res.data.data)
      toast.success('Profile updated')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="max-w-lg mx-auto space-y-4">
      {/* Profile Header Card */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-orb-100 text-orb-700 rounded-full flex items-center justify-center text-2xl font-bold flex-shrink-0">
            {(user?.fullName || user?.username || 'U')[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-gray-900 truncate">{user?.fullName || user?.username}</h2>
            <p className="text-sm text-gray-500">@{user?.username}</p>
            {wallet?.walletTag && (
              <p className="text-xs text-orb-600 font-medium mt-0.5">{wallet.walletTag}</p>
            )}
          </div>
        </div>
      </motion.div>

      {/* Account Details */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="px-5 sm:px-6 pt-5 pb-2">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Account Details</h3>
        </div>
        
        <div className="divide-y divide-gray-50">
          <div className="flex items-center gap-3 px-5 sm:px-6 py-4">
            <AtSign className="w-5 h-5 text-gray-400 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-400">Username</p>
              <p className="text-sm font-medium text-gray-900">@{user?.username}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 px-5 sm:px-6 py-4">
            <Mail className="w-5 h-5 text-gray-400 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-400">Email</p>
              <p className="text-sm font-medium text-gray-900 truncate">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 px-5 sm:px-6 py-4">
            <Shield className="w-5 h-5 text-gray-400 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-400">Transfer PIN</p>
              <p className="text-sm font-medium text-gray-900">••••</p>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Name */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Edit Profile</h3>
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orb-500 focus:border-transparent"
              placeholder="Your full name" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-3.5 bg-orb-800 text-white rounded-xl font-semibold text-sm hover:bg-orb-700 disabled:opacity-50 transition-colors active:scale-[0.98]">
            {loading ? 'Updating...' : 'Save Changes'}
          </button>
        </form>
      </div>

      {/* Sign Out */}
      <button onClick={handleLogout}
        className="w-full bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 flex items-center justify-between group hover:border-red-200 transition-colors active:scale-[0.99]">
        <div className="flex items-center gap-3">
          <LogOut className="w-5 h-5 text-red-500" />
          <span className="text-sm font-semibold text-red-600">Sign Out</span>
        </div>
        <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-red-300" />
      </button>
    </div>
  )
}
