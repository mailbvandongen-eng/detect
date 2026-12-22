import { motion } from 'framer-motion'
import { MapPin } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useSettingsStore } from '../../store/settingsStore'
import { useUIStore } from '../../store/uiStore'
import { useControlSlot } from '../../hooks/useControlSlot'

export function AddVondstButton() {
  const { isAuthenticated, loginAnonymous } = useAuth()
  const vondstenLocalOnly = useSettingsStore(state => state.vondstenLocalOnly)
  const showVondstButton = useSettingsStore(state => state.showVondstButton)
  const openVondstForm = useUIStore(state => state.openVondstForm)

  const slotStyle = useControlSlot('vondst', showVondstButton)

  // Don't render if disabled in settings
  if (!showVondstButton) return null

  const handleClick = () => {
    // If using local storage, no auth needed
    if (vondstenLocalOnly) {
      openVondstForm()
      return
    }

    // If using cloud, require auth
    if (!isAuthenticated) {
      if (confirm('Je moet ingelogd zijn om vondsten in de cloud op te slaan. Anoniem inloggen?')) {
        loginAnonymous()
      }
      return
    }
    openVondstForm()
  }

  return (
    <>
      {/* Square button, same size as GPS button, positioned to its left */}
      <motion.button
        style={slotStyle}
        className="fixed z-[1000] w-11 h-11 bg-orange-500 hover:bg-orange-600 text-white rounded-xl shadow-sm flex items-center justify-center cursor-pointer border-0 outline-none backdrop-blur-sm"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleClick}
        title="Vondst toevoegen"
      >
        <MapPin size={22} strokeWidth={2} />
      </motion.button>

      {/* Het formulier zelf staat in App.tsx (ook voor lang drukken); hier niet nog eens (dubbel tot 2.62.0). */}
    </>
  )
}
