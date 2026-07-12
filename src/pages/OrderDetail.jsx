import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import supabase from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { format, parseISO } from 'date-fns'
import './OrderDetail.css'

export default function OrderDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  const [loading, setLoading] = useState(true)
  const [order, setOrder] = useState(null)
  const [items, setItems] = useState([])

  useEffect(() => {
    fetchOrder()
  }, [id])

  const fetchOrder = async () => {
    try {
      setLoading(true)

      const { data: orderData, error: orderError } = await supabase
        .from('purchase_orders')
        .select(`
          *,
          suppliers(name, email, phone, address, city, country),
          profiles!purchase_orders_user_id_fkey(full_name, email)
        `)
        .eq('id', id)
        .maybeSingle()

      if (orderError) throw orderError
      if (!orderData) {
        toast.error('Order not found')
        navigate('/orders')
        return
      }

      const { data: itemsData, error: itemsError } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', id)

      if (itemsError) throw itemsError

      setOrder(orderData)
      setItems(itemsData || [])
    } catch (error) {
      console.error('Error fetching order:', error)
      toast.error('Failed to load order')
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (newStatus) => {
    try {
      const updateData = { status: newStatus }
      if (newStatus === 'delivered') {
        updateData.actual_delivery_date = new Date().toISOString().split('T')[0]
      }

      const { error } = await supabase
        .from('purchase_orders')
        .update(updateData)
        .eq('id', id)

      if (error) throw error

      toast.success(`Order status updated to ${newStatus}`)
      fetchOrder()
    } catch (error) {
      console.error('Error updating order:', error)
      toast.error('Failed to update order')
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'warning'
      case 'processing': return 'info'
      case 'delivered': return 'success'
      case 'cancelled': return 'danger'
      default: return ''
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="order-detail loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (!order) return null

  return (
    <div className="order-detail">
      <div className="order-header">
        <div className="header-left">
          <Link to="/orders" className="back-link">← Back to Orders</Link>
          <h1>{order.order_number}</h1>
          <span className={`status-badge ${getStatusColor(order.status)}`}>
            {order.status}
          </span>
        </div>
        <div className="header-actions">
          <button className="btn btn-outline" onClick={handlePrint}>
            🖨️ Print
          </button>
          {isAdmin() && order.status !== 'cancelled' && order.status !== 'delivered' && (
            <>
              {order.status === 'pending' && (
                <button className="btn btn-primary" onClick={() => updateStatus('processing')}>
                  Mark as Processing
                </button>
              )}
              {order.status === 'processing' && (
                <button className="btn btn-success" onClick={() => updateStatus('delivered')}>
                  Mark as Delivered
                </button>
              )}
              <button className="btn btn-danger" onClick={() => updateStatus('cancelled')}>
                Cancel Order
              </button>
            </>
          )}
        </div>
      </div>

      <div className="order-content">
        <div className="info-cards">
          <div className="info-card">
            <h3>Supplier Information</h3>
            <div className="info-row">
              <span className="label">Name:</span>
              <span className="value">{order.suppliers?.name || '-'}</span>
            </div>
            <div className="info-row">
              <span className="label">Email:</span>
              <span className="value">{order.suppliers?.email || '-'}</span>
            </div>
            <div className="info-row">
              <span className="label">Phone:</span>
              <span className="value">{order.suppliers?.phone || '-'}</span>
            </div>
            <div className="info-row">
              <span className="label">Address:</span>
              <span className="value">
                {[order.suppliers?.address, order.suppliers?.city, order.suppliers?.country]
                  .filter(Boolean)
                  .join(', ') || '-'}
              </span>
            </div>
          </div>

          <div className="info-card">
            <h3>Order Information</h3>
            <div className="info-row">
              <span className="label">Order Date:</span>
              <span className="value">{format(parseISO(order.created_at), 'MMM d, yyyy')}</span>
            </div>
            <div className="info-row">
              <span className="label">Created By:</span>
              <span className="value">{order.profiles?.full_name || '-'}</span>
            </div>
            <div className="info-row">
              <span className="label">Expected Delivery:</span>
              <span className="value">
                {order.expected_delivery_date
                  ? format(parseISO(order.expected_delivery_date), 'MMM d, yyyy')
                  : '-'}
              </span>
            </div>
            {order.actual_delivery_date && (
              <div className="info-row">
                <span className="label">Actual Delivery:</span>
                <span className="value">
                  {format(parseISO(order.actual_delivery_date), 'MMM d, yyyy')}
                </span>
              </div>
            )}
            {order.notes && (
              <div className="info-row">
                <span className="label">Notes:</span>
                <span className="value">{order.notes}</span>
              </div>
            )}
          </div>
        </div>

        <div className="items-section">
          <h3>Order Items</h3>
          <table className="items-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Quantity</th>
                <th>Unit Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id}>
                  <td>{item.product_name}</td>
                  <td><code>{item.sku}</code></td>
                  <td>{item.quantity}</td>
                  <td>${item.unit_price.toFixed(2)}</td>
                  <td>${item.total_price.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="order-summary-card">
          <h3>Order Summary</h3>
          <div className="summary-rows">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>${order.subtotal?.toFixed(2) || '0.00'}</span>
            </div>
            <div className="summary-row">
              <span>Tax</span>
              <span>${order.tax_amount?.toFixed(2) || '0.00'}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span>${order.shipping_cost?.toFixed(2) || '0.00'}</span>
            </div>
            {order.discount > 0 && (
              <div className="summary-row discount">
                <span>Discount</span>
                <span>-${order.discount?.toFixed(2)}</span>
              </div>
            )}
            <div className="summary-row total">
              <span>Grand Total</span>
              <span>${order.total_amount?.toFixed(2) || '0.00'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
