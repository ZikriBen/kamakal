import SaveMealModal from './SaveMealModal'

export default function ManualMealModal({ onSave, onClose }) {
  const handleSave = (meal) => {
    onSave({ ...meal, source: 'manual' })
  }

  return (
    <SaveMealModal
      initialName=""
      initialCalories=""
      onSave={handleSave}
      onClose={onClose}
    />
  )
}
