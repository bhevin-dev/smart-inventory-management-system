import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import supabase from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import './FormPages.css'

export default function SupplierForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: 'USA',
    postal_code: '',
    website: '',
    tax_id: '',
    payment_terms: 'Net 30',
    notes: '',
    rating: 5,
  })

  const isEdit = !!id

  useEffect(() => {
    if (id) fetchSupplier()
  }, [id])

  const fetchSupplier = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (error) throw error
      if (!data) {
        toast.error('Supplier not found')
        navigate('/suppliers')
        return
      }

      setFormData({
        ...data,
        rating: data.rating?.toString() || '5',
      })
    } catch (error) {
      console.error('Error fetching supplier:', error)
      toast.error('Failed to load supplier')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.name) {
      toast.error('Supplier name is required')
      return
    }

    setLoading(true)
    try {
      const supplierData = {
        name: formData.name,
        contact_person: formData.contact_person || null,
        email: formData.email || null,
        phone: formData.phone || null,
        address: formData.address || null,
        city: formData.city || null,
        country: formData.country || 'USA',
        postal_code: formData.postal_code || null,
        website: formData.website || null,
        tax_id: formData.tax_id || null,
        payment_terms: formData.payment_terms || 'Net 30',
        notes: formData.notes || null,
        rating: parseInt(formData.rating) || 5,
      }

      let error
      if (isEdit) {
        const result = await supabase
          .from('suppliers')
          .update(supplierData)
          .eq('id', id)
        error = result.error
      } else {
        const result = await supabase
          .from('suppliers')
          .insert(supplierData)
        error = result.error
      }

      if (error) throw error

      // Log activity
      await supabase.from('activity_logs').insert({
        user_id: user.id,
        action: isEdit ? `Updated supplier: ${formData.name}` : `Created supplier: ${formData.name}`,
        entity_type: 'supplier',
        entity_id: id,
        entity_name: formData.name,
      })

      toast.success(isEdit ? 'Supplier updated successfully' : 'Supplier created successfully')
      navigate('/suppliers')
    } catch (error) {
      console.error('Error saving supplier:', error)
      toast.error('Failed to save supplier')
    } finally {
      setLoading(false)
    }
  }

  if (loading && isEdit) {
    return (
      <div className="form-page loading">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div className="form-page">
      <div className="form-header">
        <h1>{isEdit ? 'Edit Supplier' : 'Add New Supplier'}</h1>
        <button className="btn btn-outline" onClick={() => navigate('/suppliers')}>
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit} className="form-container">
        <div className="form-section">
          <h2>Basic Information</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="name">Supplier Name *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter company name"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="contact_person">Contact Person</label>
              <input
                type="text"
                id="contact_person"
                name="contact_person"
                value={formData.contact_person}
                onChange={handleChange}
                placeholder="Primary contact name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="contact@company.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+1 234 567 8900"
              />
            </div>

            <div className="form-group">
              <label htmlFor="website">Website</label>
              <input
                type="url"
                id="website"
                name="website"
                value={formData.website}
                onChange={handleChange}
                placeholder="https://www.example.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="rating">Rating</label>
              <select
                id="rating"
                name="rating"
                value={formData.rating}
                onChange={handleChange}
              >
                {[5, 4, 3, 2, 1].map(n => (
                  <option key={n} value={n}>{'★'.repeat(n)}{'☆'.repeat(5-n)} ({n}/5)</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="form-section">
          <h2>Address</h2>
          <div className="form-grid">
            <div className="form-group full-width">
              <label htmlFor="address">Street Address</label>
              <input
                type="text"
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="123 Business Ave"
              />
            </div>

            <div className="form-group">
              <label htmlFor="city">City</label>
              <input
                type="text"
                id="city"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="New York"
              />
            </div>

            <div className="form-group">
              <label htmlFor="country">Country</label>
              <input
                type="text"
                id="country"
                name="country"
                value={formData.country}
                onChange={handleChange}
                placeholder="USA"
              />
            </div>

            <div className="form-group">
              <label htmlFor="postal_code">Postal Code</label>
              <input
                type="text"
                id="postal_code"
                name="postal_code"
                value={formData.postal_code}
                onChange={handleChange}
                placeholder="10001"
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h2>Business Details</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="tax_id">Tax ID / VAT Number</label>
              <input
                type="text"
                id="tax_id"
                name="tax_id"
                value={formData.tax_id}
                onChange={handleChange}
                placeholder="XX-XXXXXXX"
              />
            </div>

            <div className="form-group">
              <label htmlFor="payment_terms">Payment Terms</label>
              <select
                id="payment_terms"
                name="payment_terms"
                value={formData.payment_terms}
                onChange={handleChange}
              >
                <option value="Net 15">Net 15</option>
                <option value="Net 30">Net 30</option>
                <option value="Net 45">Net 45</option>
                <option value="Net 60">Net 60</option>
                <option value="Due on Receipt">Due on Receipt</option>
                <option value="COD">COD</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Additional notes about this supplier..."
                rows={3}
              />
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate('/suppliers')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : (isEdit ? 'Update Supplier' : 'Add Supplier')}
          </button>
        </div>
      </form>
    </div>
  )
}
