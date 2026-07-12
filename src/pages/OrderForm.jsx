import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import supabase from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import './FormPages.css'

export default function OrderForm() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [selectedSupplier, setSelectedSupplier] = useState('')
  const [orderItems, setOrderItems] = useState([])
  const [notes, setNotes] = useState('')
  const [expectedDelivery, setExpectedDelivery] = useState('')
  const [subtotal, setSubtotal] = useState(0)
  const [tax, setTax] = useState(0)
  const [shipping, setShipping] = useState(0)
  const [discount, setDiscount] = useState(0)

  useEffect(() => {
    fetchSuppliers()
    fetchProducts()
  }, [])

  useEffect(() => {
    calculateTotals()
  }, [orderItems, tax, shipping, discount])

  const fetchSuppliers = async () => {
    const { data } = await supabase
      .from('suppliers')
      .select('id, name')
      .eq('is_active', true)
      .order('name')
    setSuppliers(data || [])
  }

  const fetchProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select('id, name, sku, unit_price, cost_price, quantity')
      .eq('is_active', true)
      .order('name')
    setProducts(data || [])
  }

  const addItem = () => {
    setOrderItems([...orderItems, {
      id: Date.now(),
      product_id: '',
      product_name: '',
      sku: '',
      quantity: 1,
      unit_price: 0,
    }])
  }

  const removeItem = (index) => {
    setOrderItems(orderItems.filter((_, i) => i !== index))
  }

  const updateItem = (index, field, value) => {
    const items = [...orderItems]
    items[index][field] = value

    if (field === 'product_id') {
      const product = products.find(p => p.id === value)
      if (product) {
        items[index].product_name = product.name
        items[index].sku = product.sku
        items[index].unit_price = product.cost_price || product.unit_price
      }
    }

    setOrderItems(items)
  }

  const calculateTotals = () => {
    const sub = orderItems.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0)
    setSubtotal(sub)
  }

  const grandTotal = subtotal + tax + shipping - discount

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!selectedSupplier) {
      toast.error('Please select a supplier')
      return
    }

    if (orderItems.length === 0) {
      toast.error('Please add at least one item')
      return
    }

    if (orderItems.some(item => !item.product_id)) {
      toast.error('Please select products for all items')
      return
    }

    setLoading(true)
    try {
      // Generate order number
      const orderNumber = `PO${Date.now().toString().slice(-10)}`

      // Create purchase order
      const { data: order, error: orderError } = await supabase
        .from('purchase_orders')
        .insert({
          order_number: orderNumber,
          supplier_id: selectedSupplier,
          user_id: user.id,
          total_amount: grandTotal,
          subtotal,
          tax_amount: tax,
          shipping_cost: shipping,
          discount,
          notes,
          expected_delivery_date: expectedDelivery || null,
          status: 'pending',
        })
        .select()
        .single()

      if (orderError) throw orderError

      // Create order items
      const itemsData = orderItems.map(item => ({
        order_id: order.id,
        product_id: item.product_id,
        product_name: item.product_name,
        sku: item.sku,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.quantity * item.unit_price,
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsData)

      if (itemsError) throw itemsError

      // Update product quantities
      for (const item of orderItems) {
        const product = products.find(p => p.id === item.product_id)
        if (product) {
          await supabase
            .from('products')
            .update({ quantity: product.quantity + item.quantity })
            .eq('id', item.product_id)
        }
      }

      // Log activity
      await supabase.from('activity_logs').insert({
        user_id: user.id,
        action: `Created purchase order: ${orderNumber}`,
        entity_type: 'order',
        entity_id: order.id,
        entity_name: orderNumber,
      })

      // Create notification for low stock products
      for (const item of orderItems) {
        const product = products.find(p => p.id === item.product_id)
        if (product) {
          const newQty = product.quantity + item.quantity
          if (newQty <= product.reorder_level) {
            await supabase.from('notifications').insert({
              user_id: user.id,
              title: 'Low Stock Alert',
              message: `${item.product_name} is still below reorder level (${newQty} units)`,
              type: 'warning',
              entity_type: 'product',
              entity_id: item.product_id,
            })
          }
        }
      }

      toast.success('Purchase order created successfully')
      navigate('/orders')
    } catch (error) {
      console.error('Error creating order:', error)
      toast.error('Failed to create order')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="form-page">
      <div className="form-header">
        <h1>Create Purchase Order</h1>
        <button className="btn btn-outline" onClick={() => navigate('/orders')}>
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit} className="form-container">
        <div className="form-section">
          <h2>Order Details</h2>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="supplier">Supplier *</label>
              <select
                id="supplier"
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value)}
                required
              >
                <option value="">Select supplier</option>
                {suppliers.map(sup => (
                  <option key={sup.id} value={sup.id}>{sup.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="expectedDelivery">Expected Delivery Date</label>
              <input
                type="date"
                id="expectedDelivery"
                value={expectedDelivery}
                onChange={(e) => setExpectedDelivery(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div className="form-group full-width">
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional notes..."
                rows={2}
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <div className="section-header">
            <h2>Order Items</h2>
            <button type="button" className="btn btn-outline" onClick={addItem}>
              + Add Item
            </button>
          </div>

          {orderItems.length === 0 ? (
            <div className="empty-items">
              <p>No items added yet. Click "Add Item" to begin.</p>
            </div>
          ) : (
            <div className="items-table">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {orderItems.map((item, index) => (
                    <tr key={item.id}>
                      <td>
                        <select
                          value={item.product_id}
                          onChange={(e) => updateItem(index, 'product_id', e.target.value)}
                          required
                        >
                          <option value="">Select product</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="text"
                          value={item.sku}
                          readOnly
                          className="readonly"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                          min="1"
                          required
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={item.unit_price}
                          onChange={(e) => updateItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                          step="0.01"
                          min="0"
                          required
                        />
                      </td>
                      <td className="total">${(item.quantity * item.unit_price).toFixed(2)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-icon danger"
                          onClick={() => removeItem(index)}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="form-section">
          <h2>Order Summary</h2>
          <div className="summary-grid">
            <div className="form-group">
              <label>Subtotal</label>
              <input type="text" value={`$${subtotal.toFixed(2)}`} readOnly className="readonly" />
            </div>

            <div className="form-group">
              <label htmlFor="tax">Tax ($)</label>
              <input
                type="number"
                id="tax"
                value={tax}
                onChange={(e) => setTax(parseFloat(e.target.value) || 0)}
                step="0.01"
                min="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="shipping">Shipping ($)</label>
              <input
                type="number"
                id="shipping"
                value={shipping}
                onChange={(e) => setShipping(parseFloat(e.target.value) || 0)}
                step="0.01"
                min="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="discount">Discount ($)</label>
              <input
                type="number"
                id="discount"
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                step="0.01"
                min="0"
              />
            </div>

            <div className="form-group full-width">
              <label>Grand Total</label>
              <div className="grand-total">${grandTotal.toFixed(2)}</div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate('/orders')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating...' : 'Create Order'}
          </button>
        </div>
      </form>
    </div>
  )
}
