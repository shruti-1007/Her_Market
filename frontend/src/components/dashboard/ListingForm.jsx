import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { createListing, updateListing } from '../../api/listings.js'
import { errorMessage } from '../../api/errors.js'
import { CATEGORIES, formatNumber, inputClass } from '../../constants.js'
import { imageUrl } from '../../api/client.js'
import { detectMaterials } from '../../api/pricing.js'
import PricingAssistant from './PricingAssistant.jsx'

function Label({ text, children }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="font-label text-label-md text-on-surface">{text}</span>
      {children}
    </label>
  )
}

export default function ListingForm({ listing, onSaved, onCancel }) {
  const { t } = useTranslation()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(listing?.image ? imageUrl(listing.image) : '')
  const [title, setTitle] = useState(listing?.title || '')
  const [category, setCategory] = useState(listing?.category || '')
  const [price, setPrice] = useState(listing?.price ?? '')
  const [packSize, setPackSize] = useState(listing?.packSize || '')
  const [priceMethod, setPriceMethod] = useState(listing ? 'manual' : null)
  const [aiStatus, setAiStatus] = useState('idle')
  const [suggestedMaterials, setSuggestedMaterials] = useState([])
  const [pricingInfo, setPricingInfo] = useState(null)
  const imageInput = useRef(null)
  const analysisRequest = useRef(0)

  useEffect(() => {
    if (!imagePreview.startsWith('blob:')) return undefined
    return () => URL.revokeObjectURL(imagePreview)
  }, [imagePreview])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)

    const formData = new FormData(event.currentTarget)
    if (!formData.get('image')?.size) formData.delete('image') // no new image chosen
    if (pricingInfo) formData.set('pricing', JSON.stringify(pricingInfo))

    try {
      const data = listing
        ? await updateListing(listing._id, formData)
        : await createListing(formData)
      onSaved(data.listing)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleImageChange(event) {
    const file = event.target.files?.[0] || null
    setImageFile(file)
    setImagePreview(file ? URL.createObjectURL(file) : (listing?.image ? imageUrl(listing.image) : ''))
    setPricingInfo(null)
    setError('')
    if (!listing && file) {
      const requestId = ++analysisRequest.current
      setPriceMethod('ai')
      setAiStatus('loading')
      setSuggestedMaterials([])
      try {
        const result = await detectMaterials(file)
        if (requestId !== analysisRequest.current) return
        setTitle(result.productNameSuggestion || '')
        setCategory(result.categorySuggestion || '')
        setSuggestedMaterials(result.materials)
        setAiStatus('ready')
      } catch (err) {
        if (requestId !== analysisRequest.current) return
        setError(errorMessage(err))
        setAiStatus('failed')
      }
    } else if (!listing) {
      analysisRequest.current += 1
      setAiStatus('idle')
      setSuggestedMaterials([])
      setPriceMethod(null)
      setTitle('')
      setCategory('')
    }
  }

  function chooseOwnPrice() {
    analysisRequest.current += 1
    setAiStatus('manual')
    setPricingInfo(null)
    setPriceMethod('manual')
    setError('')
  }

  function finishPricing({ price: suggestedPrice, pricing }) {
    setPrice(suggestedPrice)
    setPricingInfo({
      ...pricing,
      suggestedPriceNpr: suggestedPrice,
      totalCostNpr: pricing.totalCostNpr,
    })
    setAiStatus('complete')
    setPriceMethod('manual')
  }

  const showPrice = Boolean(listing || (imageFile && priceMethod === 'manual'))
  const canSubmit = !saving && showPrice && (Boolean(listing || imageFile)) && title.trim().length >= 3 && Boolean(category) && price !== '' && Number.isFinite(Number(price)) && Number(price) >= 0

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm sm:p-7"
    >
      <div className="border-b border-outline-variant pb-4">
        <p className="font-label text-label-md uppercase tracking-wide text-primary">{t('Your products')}</p>
        <h2 className="mt-1 font-headline text-title-lg text-on-surface">
          {listing ? t('Edit listing') : t('Add a listing')}
        </h2>
      </div>

      {!listing && (
        <>
          <input
            id="new-listing-image"
            name="image"
            ref={imageInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={handleImageChange}
            className="sr-only"
          />
          {!imageFile && (
            <section className="rounded-2xl border-2 border-dashed border-primary/40 bg-primary-container p-5 text-center sm:p-8">
              <span className="material-symbols-outlined text-headline-lg text-primary" aria-hidden="true">add_a_photo</span>
              <h3 className="mt-2 font-headline text-title-lg text-on-primary-container">{t('Start with one product photo')}</h3>
              <p className="mt-1 font-body text-body-md text-on-primary-container">{t('We’ll suggest a product name and help you work out a price.')}</p>
              <label htmlFor="new-listing-image" className="mt-5 inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-6 font-label text-label-md text-on-primary hover:opacity-95">
                <span className="material-symbols-outlined" aria-hidden="true">photo_camera</span>
                {t('Take or choose a photo')}
              </label>
              <p className="mt-3 font-body text-sm text-on-primary-container">{t('JPG, PNG or WEBP · up to 5 MB')}</p>
            </section>
          )}
        </>
      )}

      {listing && (
        <Label text={t('Replace image (optional)')}>
          <input
            name="image"
            ref={imageInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={handleImageChange}
            className={inputClass}
          />
        </Label>
      )}

      {imagePreview && (
        <div className="flex flex-col gap-2 rounded-xl bg-surface-container-low p-3 sm:flex-row sm:items-center">
          <img
            src={imagePreview}
            alt={t('Preview of your product')}
            className="h-40 w-full rounded-lg bg-white object-contain sm:w-40"
          />
          <div className="flex flex-col gap-1">
            <p className="font-label text-label-md text-on-surface">{t('Your product photo')}</p>
            {imageFile && <p className="font-body text-sm text-on-surface-variant">{imageFile.name}</p>}
          </div>
          {imageFile && (
            listing ? (
              <button type="button" onClick={() => { setImageFile(null); setImagePreview(listing?.image ? imageUrl(listing.image) : ''); setPricingInfo(null); if (imageInput.current) imageInput.current.value = '' }} className="min-h-11 self-start rounded-lg border border-outline-variant px-4 font-label text-label-md text-primary sm:ml-auto">
                {t('Remove photo')}
              </button>
            ) : (
              <label htmlFor="new-listing-image" className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-outline-variant px-4 font-label text-label-md text-primary sm:ml-auto">
                {t('Change photo')}
              </label>
            )
          )}
        </div>
      )}

      {!listing && imageFile && aiStatus === 'loading' && (
        <section className="flex items-center gap-3 rounded-xl bg-primary-container p-4" aria-live="polite">
          <span className="material-symbols-outlined animate-pulse text-primary" aria-hidden="true">auto_awesome</span>
          <div>
            <p className="font-label text-label-md text-on-primary-container">{t('Getting your product ready...')}</p>
            <p className="font-body text-sm text-on-primary-container">{t('I’m checking the photo for a product name and materials.')}</p>
          </div>
        </section>
      )}

      {!listing && imageFile && priceMethod !== 'manual' && (
        <button type="button" onClick={chooseOwnPrice} className="self-start rounded-lg px-3 py-2 font-label text-label-md text-primary underline decoration-primary/40 underline-offset-4">
          {t("I'd rather set my own price")}
        </button>
      )}

      {(listing || (imageFile && ['ready', 'manual', 'complete'].includes(aiStatus))) && (
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-outline-variant bg-white p-4">
            <p className="mb-3 font-label text-label-md text-primary">
              {aiStatus === 'ready' && title ? t('Here’s a name I suggest — change it if you like') : t('A few product details')}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Label text={t('Product name')}>
                <input name="title" required minLength={3} maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} />
              </Label>
              <Label text={t('What kind of product is it?')}>
                <select name="category" required value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>
                  <option value="" disabled>{t('Choose a category')}</option>
                  {CATEGORIES.map(([value, label]) => (
                    <option key={value} value={value}>{t(label, { context: value })}</option>
                  ))}
                </select>
              </Label>
            </div>
            {aiStatus === 'ready' && (
              <p className="mt-3 font-body text-sm text-on-surface-variant">
                {t('These are AI suggestions. Please check the name and category before continuing.')}
              </p>
            )}
          </section>

          {listing ? (
            <div className="flex flex-col gap-4">
              <Label text={t('Description')}>
                <textarea name="description" rows={3} maxLength={1000} defaultValue={listing?.description} className={inputClass} />
              </Label>
              <Label text={t('Location (leave empty to use your profile location)')}>
                <input name="location" defaultValue={listing?.location} className={inputClass} />
              </Label>
              <Label text={t('What amount does this price cover? (optional)')}>
                <input
                  name="packSize"
                  type="text"
                  maxLength={60}
                  value={packSize}
                  onChange={(event) => setPackSize(event.target.value)}
                  placeholder={t('For example: 500 g jar, 250 ml bottle, pack of 3')}
                  className={inputClass}
                />
              </Label>
            </div>
          ) : (
            <details className="rounded-xl border border-outline-variant bg-white p-4">
              <summary className="cursor-pointer font-label text-label-md text-primary">{t('Add a description or other details (optional)')}</summary>
              <div className="mt-4 flex flex-col gap-4">
                <Label text={t('Description')}>
                  <textarea name="description" rows={3} maxLength={1000} className={inputClass} />
                </Label>
                <Label text={t('Location (leave empty to use your profile location)')}>
                  <input name="location" className={inputClass} />
                </Label>
                <Label text={t('What amount does this price cover? (optional)')}>
                  <input
                    name="packSize"
                    type="text"
                    maxLength={60}
                    value={packSize}
                    onChange={(event) => setPackSize(event.target.value)}
                    placeholder={t('For example: 500 g jar, 250 ml bottle, pack of 3')}
                    className={inputClass}
                  />
                </Label>
              </div>
            </details>
          )}
        </div>
      )}

      {priceMethod === 'ai' && aiStatus === 'ready' && imageFile && (
        <PricingAssistant
          image={imageFile}
          initialMaterials={suggestedMaterials}
          onComplete={finishPricing}
          onCancel={chooseOwnPrice}
        />
      )}

      {showPrice && (
        <div className="flex flex-col gap-2">
          <Label text={t('Selling price (NPR) per {{packSize}}', { packSize: packSize.trim() || t('item') })}>
            <input
              name="price"
              type="number"
              min="0"
              step="any"
              required
              inputMode="decimal"
              value={price}
              onChange={(event) => {
                setPrice(event.target.value)
                if (pricingInfo) {
                  setPricingInfo((current) => ({ ...current, finalDecision: 'changed' }))
                }
              }}
              className={inputClass}
            />
          </Label>
          {pricingInfo && (
            <div className="rounded-lg bg-primary-container p-4 font-body text-body-md text-on-primary-container">
              <p>{t('AI suggested {{price}} NPR.', { price: formatNumber(pricingInfo.suggestedPriceNpr) })}</p>
              <p>{t('Estimated cost to make: {{cost}} NPR.', { cost: formatNumber(pricingInfo.totalCostNpr) })}</p>
              <p className="mt-1 text-sm">
                {pricingInfo.finalDecision === 'accepted'
                  ? t('You accepted the suggested price. You can still change it.')
                  : t('You chose to set the final price yourself.')}
              </p>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 font-body text-body-md text-error">{error}</p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-outline-variant pt-5">
        {showPrice && (
          <button
            type="submit"
            disabled={!canSubmit}
            className="min-h-11 rounded-lg bg-primary px-5 font-label text-label-md text-on-primary shadow-sm transition-colors hover:opacity-90 disabled:opacity-70"
          >
            {saving ? t('Saving...') : listing ? t('Save changes') : t('Publish listing')}
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-lg border border-outline-variant px-5 font-label text-label-md text-primary transition-colors hover:bg-surface-container-low"
        >
          {t('Cancel')}
        </button>
      </div>
    </form>
  )
}