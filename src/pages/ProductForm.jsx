import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import supabase from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import './FormPages.css'

export default function ProductForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode: '',
    description: '',
    category_id: '',
    supplier_id: '',
    unit_price: '',
    cost_price: '',
    quantity: '',
    reorder_level: '10',
    max_stock_level: '',
    unit: 'pcs',
    weight: '',
    dimensions: '',
    image_url: '',
    location: '',
  })

  const isEdit = !!id

  useEffect(() => {
    fetchOptions()
    if (id) fetchProduct()
  }, [id])

  const fetchOptions = async () => {
    const { data: cats } = await supabase.from('categories').select('*').order('name')
    const { data: sups } = await supabase.from('suppliers').select('id, name').eq('is_active', true).order('name')
    setCategories(cats || [])
    setSuppliers(sups || [])
  }

  const fetchProduct = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (error) throw error
      if (!data) {
        toast.error('Product not found')
        navigate('/products')
        return
      }

      setFormData({
        ...data,
        unit_price: data.unit_price?.toString() || '',
        cost_price: data.cost_price?.toString() || '',
        quantity: data.quantity?.toString() || '',
        reorder_level: data.reorder_level?.toString() || '10',
        max_stock_level: data.max_stock_level?.toString() || '',
        weight: data.weight?.toString() || '',
      })
    } catch (error) {
      console.error('Error fetching product:', error)
      toast.error('Failed to load product')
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

    if (!formData.name || !formData.sku || !formData.unit_price) {
      toast.error('Please fill in required fields')
      return
    }

    setLoading(true)
    try {
      const productData = {
        name: formData.name,
        sku: formData.sku,
        barcode: formData.barcode || null,
        description: formData.description || null,
        category_id: formData.category_id || null,
        supplier_id: formData.supplier_id || null,
        unit_price: parseFloat(formData.unit_price) || 0,
        cost_price: parseFloat(formData.cost_price) || 0,
        quantity: parseInt(formData.quantity) || 0,
        reorder_level: parseInt(formData.reorder_level) || 10,
        max_stock_level: formData.max_stock_level ? parseInt(formData.max_stock_level) : null,
        unit: formData.unit,
        weight: formData.weight ? parseFloat(formData.weight) : null,
        dimensions: formData.dimensions || null,
        image_url: formData.image_url || null,
        location: formData.location || null,
      }

      let error
      if (isEdit) {
        const result = await supabase
          .from('products')
          .update(productData)
          .eq('id', id)
        error = result.error
      } else {
        const result = await supabase
          .from('products')
          .insert(productData)
        error = result.error
      }

      if (error) {
        if (error.code === '23505') {
          toast.error('A product with this SKU already exists')
        } else {
          throw error
        }
        return
      }

      // Log activity
      await supabase.from('activity_logs').insert({
        user_id: user.id,
        action: isEdit ? `Updated product: ${formData.name}` : `Created product: ${formData.name}`,
        entity_type: 'product',
        entity_id: id,
        entity_name: formData.name,
      })

      toast.success(isEdit ? 'Product updated successfully' : 'Product created successfully')
      navigate('/products')
    } catch (error) {
      console.error('Error saving product:', error)
      toast.error('Failed to save product')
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
        <h1>{isEdit ? 'Edit Product' : 'Add New Product'}</h1>
        <button className="btn btn-outline" onClick={() => navigate('/products')}>
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit} className="form-container">
        <div className="form-section">
          <h2>Basic Information</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="name">Product Name *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter product name"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="sku">SKU *</label>
              <input
                type="text"
                id="sku"
                name="sku"
                value={formData.sku}
                onChange={handleChange}
                placeholder="e.g., SKU-001"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="barcode">Barcode</label>
              <input
                type="text"
                id="barcode"
                name="barcode"
                value={formData.barcode}
                onChange={handleChange}
                placeholder="Enter barcode"
              />
            </div>

            <div className="form-group full-width">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Product description"
                rows={3}
              />
            </div>

            <div className="form-group">
              <label htmlFor="image_url">Image URL</label>
              <input
                type="url"
                id="image_url"
                name="image_url"
                value={formData.image_url}
                onChange={handleChange}
                placeholder="https://example.com/image.jpg"
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h2>Classification</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="category_id">Category</label>
              <select
                id="category_id"
                name="category_id"
                value={formData.category_id}
                onChange={handleChange}
              >
                <option value="">Select category</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="supplier_id">Supplier</label>
              <select
                id="supplier_id"
                name="supplier_id"
                value={formData.supplier_id}
                onChange={handleChange}
              >
                <option value="">Select supplier</option>
                {suppliers.map(sup => (
                  <option key={sup.id} value={sup.id}>{sup.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="form-section">
          <h2>Pricing</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="unit_price">Unit Price ($) *</label>
              <input
                type="number"
                id="unit_price"
                name="unit_price"
                value={formData.unit_price}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                min="0"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="cost_price">Cost Price ($)</label>
              <input
                type="number"
                id="cost_price"
                name="cost_price"
                value={formData.cost_price}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                min="0"
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h2>Inventory</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="quantity">Stock Quantity</label>
              <input
                type="number"
                id="quantity"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                placeholder="0"
                min="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="reorder_level">Reorder Level</label>
              <input
                type="number"
                id="reorder_level"
                name="reorder_level"
                value={formData.reorder_level}
                onChange={handleChange}
                placeholder="10"
                min="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="max_stock_level">Max Stock Level</label>
              <input
                type="number"
                id="max_stock_level"
                name="max_stock_level"
                value={formData.max_stock_level}
                onChange={handleChange}
                placeholder="e.g., 500"
                min="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="unit">Unit</label>
              <select
                id="unit"
                name="unit"
                value={formData.unit}
                onChange={handleChange}
              >
                <option value="pcs">Pieces</option>
                <option value="kg">Kilograms</option>
                <option value="lbs">Pounds</option>
                <option value="liters">Liters</option>
                <option value="gallons">Gallons</option>
                <option value="meters">Meters</option>
                <option value="ft">Feet</option>
                <option value="boxes">Boxes</option>
              </select>
            </div>
          </div>
        </div>

        <div className="form-section">
          <h2>Additional Details</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="weight">Weight (kg)</label>
              <input
                type="number"
                id="weight"
                name="weight"
                value={formData.weight}
                onChange={handleChange}
                placeholder="0.00"
                step="0.01"
                min="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="dimensions">Dimensions</label>
              <input
                type="text"
                id="dimensions"
                name="dimensions"
                value={formData.dimensions}
                onChange={handleChange}
                placeholder="L x W x H (cm)"
              />
            </div>

            <div className="form-group">
              <label htmlFor="location">Storage Location</label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g., Warehouse A, Shelf 3"
              />
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate('/products')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : (isEdit ? 'Update Product' : 'Add Product')}
          </button>
        </div>
      </form>
    </div>
  )
}
