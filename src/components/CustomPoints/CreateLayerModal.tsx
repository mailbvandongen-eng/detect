import { useState } from 'react'
import { Layers } from 'lucide-react'
import { useUIStore } from '../../store'
import { useCustomPointLayerStore, standaardLaagKleur } from '../../store/customPointLayerStore'
import { LayerColorSettings } from '../UI/LayerColorSettings'
import { STANDAARD_VLAK_DEKKING } from '../../utils/color'
import { AppWindow } from '../UI/AppWindow'

export function CreateLayerModal() {
  const createLayerModalOpen = useUIStore(state => state.activeWindow === 'createLayer')
  const backWindow = useUIStore(state => state.backWindow)
  const { addLayer, updateLayer } = useCustomPointLayerStore()

  const [name, setName] = useState('')
  const [color, setColor] = useState<string | null>(null)
  const [fill, setFill] = useState(STANDAARD_VLAK_DEKKING)
  const reset = () => { setName(''); setColor(null); setFill(STANDAARD_VLAK_DEKKING) }

  const handleSubmit = () => {
    if (!name.trim()) return
    const id = addLayer(name.trim(), [])
    updateLayer(id, { color: color ?? standaardLaagKleur(), fillOpacity: fill })
    reset()
    backWindow()
  }

  const handleClose = () => { reset(); backWindow() }

  return (
    <AppWindow
      isOpen={createLayerModalOpen}
      title="Nieuwe laag"
      icon={<Layers size={18} />}
      placement="modal"
      onClose={handleClose}
      onBack={handleClose}
      footer={
        <div className="flex gap-3">
          <button onClick={handleClose} className="detect-window-secondary-button flex-1">
            Annuleren
          </button>
          <button
            onClick={handleSubmit}
            disabled={!name.trim()}
            className="detect-window-primary-button flex-1 disabled:opacity-50"
          >
            Aanmaken
          </button>
        </div>
      }
    >
            <div className="p-4">
              <p className="mb-4 text-sm text-gray-500">Een nieuwe puntenlaag is privé. Delen kan daarna via de laaginstellingen.</p>
              <div>
                <label htmlFor="new-point-layer-name" className="block font-medium text-gray-700 mb-1" style={{ fontSize: '0.9em' }}>
                  Naam van de laag
                </label>
                <input
                  id="new-point-layer-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="bijv. Contactpunten"
                  className="detect-form-field w-full"
                  style={{ fontSize: '1em' }}
                  autoFocus
                  onKeyDown={(event) => event.key === 'Enter' && handleSubmit()}
                />
              </div>
              <div className="mt-4">
                <LayerColorSettings color={color ?? standaardLaagKleur()} fillOpacity={fill} onColor={setColor} onFillOpacity={setFill} />
              </div>
            </div>
    </AppWindow>
  )
}
