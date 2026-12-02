import { ButtonLink } from '../components/ui'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="text-3xl font-extrabold text-gray-900">Page introuvable</h1>
      <p className="mt-3 text-gray-600">Cette adresse ne correspond à aucun outil Biocodon. Vérifiez le lien ou revenez à l’accueil.</p>
      <ButtonLink to="/" className="mt-6">
        Retour à l’accueil
      </ButtonLink>
    </div>
  )
}
