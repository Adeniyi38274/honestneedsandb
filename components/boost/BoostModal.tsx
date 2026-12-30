'use client'

import { Modal } from '@/components/Modal'
import BoostCheckout from './BoostCheckout'

interface BoostModalProps {
  campaignId: string
  campaignTitle: string
  isOpen: boolean
  onClose: () => void
  onSuccess?: (boostId: string) => void
}

export const BoostModal: React.FC<BoostModalProps> = ({ campaignId, campaignTitle, isOpen, onClose, onSuccess }) => (
  <Modal isOpen={isOpen} onClose={onClose} title="Boost your campaign">
    <BoostCheckout
      campaignId={campaignId}
      campaignTitle={campaignTitle}
      onSuccess={(id) => {
        onSuccess?.(id)
        onClose()
      }}
    />
  </Modal>
)

export default BoostModal
