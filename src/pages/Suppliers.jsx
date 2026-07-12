import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import supabase from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import './Suppliers.css'

export default function Suppliers() {
  const { isAdmin } = useAuth()
  const [loading, setLoading] = useState(true)
  const [suppliers, setSuppliers] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const itemsPerPage = 10

  useEffect(() => {
    fetchSuppliers()
  }, [searchTerm, currentPage])

  const fetchSuppliers = async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('suppliers')
        .select('*', { count: 'exact' })
        .order('name')

      if (searchTerm) {
        query = query.or(`name.ilike.%${searchTerm}%,contact_person.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`)
      }

      const from = (currentPage - 1) * itemsPerPage
      const to = from + itemsPerPage - 1

      const { data, error, count } = await query.range(from, to)

      if (error) throw error

      setSuppliers(data || [])
      setTotalPages(Math.ceil((count || 0) / itemsPerPage))
    } catch (error) {
      console.error('Error fetching suppliers:', error)
      toast.error('Failed to load suppliers')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (supplierId) => {
    if (!window.confirm('Are you sure you want to delete this supplier?')) return

    try {
      const { error } = await supabase
        .from('suppliers')
        .delete()
        .eq('id', supplierId)

      if (error) throw error

      toast.success('Supplier deleted successfully')
      fetchSuppliers()
    } catch (error) {
      console.error('Error deleting supplier:', error)
      toast.error('Failed to delete supplier')
    }
  }

  const toggleActive = async (supplier, newStatus) => {
    try {
      const { error } = await supabase
        .from('suppliers')
        .update({ is_active: newStatus })
        .eq('id', supplier.id)

      if (error) throw error

      toast.success(`Supplier ${newStatus ? 'activated' : 'deactivated'}`)
      fetchSuppliers()
    } catch (error) {
      console.error('Error updating supplier:', error)
      toast.error('Failed to update supplier status')
    }
  }

  const renderStars = (rating) => {
    return '★'.repeat(rating || 0) + '☆'.repeat(5 - (rating || 0))
  }

  return (
    <div className="suppliers-page">
      <div className="page-header">
        <div>
          <h1>Suppliers</h1>
          <p>Manage your supplier relationships</p>
        </div>
        {isAdmin() && (
          <Link to="/suppliers/new" className="btn btn-primary">
            + Add Supplier
          </Link>
        )}
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search suppliers..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setCurrentPage(1)
            }}
          />
          <span className="search-icon">🔍</span>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="loading-spinner">
            <div className="spinner"></div>
          </div>
        ) : suppliers.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">🏭</span>
            <h3>No suppliers found</h3>
            <p>Try adjusting your search or add a new supplier</p>
            {isAdmin() && (
              <Link to="/suppliers/new" className="btn btn-primary">
                Add Supplier
              </Link>
            )}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Contact Person</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Location</th>
                <th>Rating</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map(supplier => (
                <tr key={supplier.id}>
                  <td>
                    <div className="supplier-cell">
                      <div className="supplier-avatar">
                        {supplier.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="supplier-name">{supplier.name}</span>
                    </div>
                  </td>
                  <td>{supplier.contact_person || '-'}</td>
                  <td>
                    <a href={`mailto:${supplier.email}`} className="email-link">
                      {supplier.email || '-'}
                    </a>
                  </td>
                  <td>{supplier.phone || '-'}</td>
                  <td>
                    {supplier.city && supplier.country
                      ? `${supplier.city}, ${supplier.country}`
                      : supplier.country || supplier.city || '-'}
                  </td>
                  <td>
                    <span className="rating" title={`${supplier.rating}/5`}>
                      {renderStars(supplier.rating)}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${supplier.is_active ? 'active' : 'inactive'}`}>
                      {supplier.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div className="action-cell">
                      {isAdmin() && (
                        <>
                          <Link to={`/suppliers/edit/${supplier.id}`} className="btn-icon" title="Edit">
                            ✏️
                          </Link>
                          <button
                            className={`btn-icon ${supplier.is_active ? 'warning' : 'success'}`}
                            onClick={() => toggleActive(supplier, !supplier.is_active)}
                            title={supplier.is_active ? 'Deactivate' : 'Activate'}
                          >
                            {supplier.is_active ? '🔒' : '🔓'}
                          </button>
                          <button
                            className="btn-icon danger"
                            onClick={() => handleDelete(supplier.id)}
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div className="pagination">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </button>
            <span className="page-info">Page {currentPage} of {totalPages}</span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
