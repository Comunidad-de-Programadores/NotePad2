import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '@/store/useAppStore'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/Button'
import { Coffee, Pizza, Gift, Sparkles, Bitcoin } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * HU-040: Modal de Donación
 * Centered modal with donation options and payment methods
 */
export function DonationModal() {
  const { t } = useTranslation()
  const { showDonationModal, setShowDonationModal, updateDonation } = useAppStore()
  const [selectedAmount, setSelectedAmount] = useState<number | 'custom'>(0)
  const [customAmount, setCustomAmount] = useState('')
  const [neverShowAgain, setNeverShowAgain] = useState(false)
  const [showCrypto, setShowCrypto] = useState(false)

  const handleClose = () => {
    if (neverShowAgain) {
      updateDonation({
        neverShowDonationModal: true,
        lastDonationPromptDate: new Date(),
      })
    } else {
      updateDonation({
        lastDonationPromptDate: new Date(),
      })
    }
    setShowDonationModal(false)
    setSelectedAmount(0)
    setCustomAmount('')
    setNeverShowAgain(false)
  }

  const handleMaybeLater = () => {
    updateDonation({
      lastDonationPromptDate: new Date(),
    })
    setShowDonationModal(false)
  }

  const donationOptions = [
    { amount: 3, label: t('donation.amounts.coffee'), icon: Coffee, color: 'from-amber-500 to-orange-500' },
    { amount: 10, label: t('donation.amounts.pizza'), icon: Pizza, color: 'from-red-500 to-pink-500' },
    { amount: 25, label: t('donation.amounts.generous'), icon: Gift, color: 'from-purple-500 to-indigo-500' },
  ]

  const handleDonate = (method: 'paypal' | 'kofi' | 'buymeacoffee') => {
    const amount = selectedAmount === 'custom' ? parseFloat(customAmount) : selectedAmount

    // Open donation links (these would be replaced with actual payment integration)
    const urls = {
      paypal: `https://www.paypal.com/donate?amount=${amount}`,
      kofi: 'https://ko-fi.com/blocnotas2',
      buymeacoffee: 'https://buymeacoffee.com/blocnotas2',
    }

    window.open(urls[method], '_blank')
    handleClose()
  }

  return (
    <Dialog open={showDonationModal} onOpenChange={setShowDonationModal}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            {t('donation.title')}<span className="text-red-500">❤️</span>
          </DialogTitle>
            {t('donation.description')}
            hacer una donación para apoyar su desarrollo continuo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Donation Amount Options */}
          <div className="grid grid-cols-3 gap-3">
            {donationOptions.map((option) => {
              const Icon = option.icon
              return (
                <button
                  key={option.amount}
                  onClick={() => setSelectedAmount(option.amount)}
                  className={cn(
                    'relative flex flex-col items-center justify-center',
                    'p-4 rounded-lg border-2',
                    'transition-all duration-200',
                    'hover:scale-105 hover:shadow-md',
                    selectedAmount === option.amount
                      ? 'border-accent bg-accent/10'
                      : 'border-border hover:border-accent/50'
                  )}
                >
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full mb-2 flex items-center justify-center',
                      'bg-gradient-to-br',
                      option.color
                    )}
                  >
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-lg font-bold text-text-primary">${option.amount}</div>
                  <div className="text-xs text-text-secondary mt-1">{option.label}</div>
                </button>
              )
            })}
          </div>

          {/* Custom Amount */}
          <div className="space-y-2">
            <button
              onClick={() => setSelectedAmount('custom')}
              className={cn(
                'w-full flex items-center justify-center gap-2',
                'p-3 rounded-lg border-2',
                'transition-all duration-200',
                'hover:scale-[1.02] hover:shadow-md',
                selectedAmount === 'custom'
                  ? 'border-accent bg-accent/10'
                  : 'border-border hover:border-accent/50'
              )}
            >
              <Sparkles className="w-5 h-5 text-accent" />
              <span className="font-medium text-text-primary">{t('donation.customAmount')}</span>
            </button>

            {selectedAmount === 'custom' && (
              <div className="flex items-center gap-2">
                <span className="text-2xl text-text-primary">$</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Ingresa un monto"
                  className="flex-1 px-3 py-2 rounded-lg border border-border bg-surface text-text-primary placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-accent"
                  autoFocus
                />
              </div>
            )}
          </div>

          {/* Payment Methods */}
          <div className="space-y-3 pt-2">
            <div className="text-sm font-medium text-text-primary text-center">{t('donation.paymentMethods')}</div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={() => handleDonate('paypal')}
                disabled={!selectedAmount || (selectedAmount === 'custom' && !customAmount)}
                className="bg-[#0070ba] hover:bg-[#005ea6] text-white"
              >
                💳 PayPal
              </Button>

              <Button
                onClick={() => handleDonate('kofi')}
                disabled={!selectedAmount || (selectedAmount === 'custom' && !customAmount)}
                className="bg-[#ff5e5b] hover:bg-[#e04d4a] text-white"
              >
                ☕ Ko-fi
              </Button>
            </div>

            <Button
              onClick={() => handleDonate('buymeacoffee')}
              disabled={!selectedAmount || (selectedAmount === 'custom' && !customAmount)}
              className="w-full bg-[#FFDD00] hover:bg-[#e6c700] text-black"
            >
              ☕ Buy Me a Coffee
            </Button>

            <button
              onClick={() => setShowCrypto(!showCrypto)}
              className="w-full flex items-center justify-center gap-2 p-2 rounded-lg border border-border hover:bg-surface transition-colors"
            >
              <Bitcoin className="w-4 h-4" />
              <span className="text-sm text-text-primary">
                {showCrypto ? 'Ocultar' : 'Mostrar'} opciones de Crypto
              </span>
            </button>

            {showCrypto && (
              <div className="p-4 rounded-lg bg-surface border border-border space-y-3">
                <div className="text-sm text-center text-text-secondary">
                  Escanea el código QR o copia la dirección:
                </div>

                <div className="space-y-2">
                  <div className="p-3 rounded bg-background border border-border">
                    <div className="text-xs font-medium text-text-primary mb-1">Bitcoin (BTC)</div>
                    <div className="text-xs text-text-secondary font-mono break-all">
                      bc1q... (dirección de ejemplo)
                    </div>
                  </div>

                  <div className="p-3 rounded bg-background border border-border">
                    <div className="text-xs font-medium text-text-primary mb-1">Ethereum (ETH)</div>
                    <div className="text-xs text-text-secondary font-mono break-all">
                      0x... (dirección de ejemplo)
                    </div>
                  </div>
                </div>

                <div className="text-xs text-center text-text-secondary italic">
                  Nota: Reemplaza con tus direcciones reales de crypto
                </div>
              </div>
            )}
          </div>

          {/* Never Show Again Checkbox */}
          <label className="flex items-center gap-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={neverShowAgain}
              onChange={(e) => setNeverShowAgain(e.target.checked)}
              className="w-4 h-4 rounded border-border text-accent focus:ring-2 focus:ring-accent focus:ring-offset-0"
            />
            <span className="text-sm text-text-secondary group-hover:text-text-primary transition-colors">
              No volver a mostrar este mensaje
            </span>
          </label>
        </div>

        <DialogFooter className="flex-col sm:flex-col gap-2">
          <Button onClick={handleMaybeLater} variant="outline" className="w-full">
            {t('donation.maybeLater')}
          </Button>

          <div className="text-xs text-center text-text-secondary pt-2">
            Gracias por usar Bloc de Notas 2 🙏
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
