import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import supabase from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import './Products.css'

export default function Products() {
  const { isAdmin } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '')
  const [stockFilter, setStockFilter] = useState(searchParams.get('filter') || 'all')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedProducts, setSelectedProducts] = useState([])
  const itemsPerPage = 10

  useEffect(() => {
    fetchCategories()
    fetchProducts()
  }, [searchTerm, selectedCategory, stockFilter, currentPage])

  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name')

    if (!error) setCategories(data || [])
  }

  const fetchProducts = async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('products')
        .select('*, categories(name, color), suppliers(name)', { count: 'exact' })
        .order('created_at', { ascending: false })

      if (searchTerm) {
        query = query.or(`name.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%,barcode.ilike.%${searchTerm}%`)
      }

      if (selectedCategory) {
        query = query.eq('category_id', selectedCategory)
      }

      if (stockFilter === 'low-stock') {
        query = query.eq('is_low_stock', true)
      } else if (stockFilter === 'in-stock') {
        query = query.gt('quantity', 0)
      } else if (stockFilter === 'out-of-stock') {
        query = query.eq('quantity', 0)
      }

      const from = (currentPage - 1) * itemsPerPage
      const to = from + itemsPerPage - 1

      const { data, error, count } = await query.range(from, to)

      if (error) throw error

      setProducts(data || [])
      setTotalPages(Math.ceil((count || 0) / itemsPerPage))
    } catch (error) {
      console.error('Error fetching products:', error)
      toast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId)

      if (error) throw error

      toast.success('Product deleted successfully')
      fetchProducts()
    } catch (error) {
      console.error('Error deleting product:', error)
      toast.error('Failed to delete product')
    }
  }

  const handleBulkDelete = async () => {
    if (selectedProducts.length === 0) return
    if (!window.confirm(`Are you sure you want to delete ${selectedProducts.length} products?`)) return

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .in('id', selectedProducts)

      if (error) throw error

      toast.success(`${selectedProducts.length} products deleted`)
      setSelectedProducts([])
      fetchProducts()
    } catch (error) {
      console.error('Error deleting products:', error)
      toast.error('Failed to delete products')
    }
  }

  const toggleSelectAll = () => {
    if (selectedProducts.length === products.length) {
      setSelectedProducts([])
    } else {
      setSelectedProducts(products.map(p => p.id))
    }
  }

  const toggleSelect = (productId) => {
    if (selectedProducts.includes(productId)) {
      setSelectedProducts(selectedProducts.filter(id => id !== productId))
    } else {
      setSelectedProducts([...selectedProducts, productId])
    }
  }

  const getStockStatus = (product) => {
    if (product.quantity === 0) return { label: 'Out of Stock', class: 'out-of-stock' }
    if (product.quantity <= product.reorder_level) return { label: 'Low Stock', class: 'low-stock' }
    return { label: 'In Stock', class: 'in-stock' }
  }

  return (
    <div className="products-page">
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p>Manage your inventory items</p>
        </div>
        {isAdmin() && (
          <Link to="/products/new" className="btn btn-primary">
            + Add Product
          </Link>
        )}
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setCurrentPage(1)
            }}
          />
          <span className="search-icon">🔍</span>
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value)
            setCurrentPage(1)
          }}
          className="filter-select"
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>

        <select
          value={stockFilter}
          onChange={(e) => {
            setStockFilter(e.target.value)
            setCurrentPage(1)
          }}
          className="filter-select"
        >
          <option value="all">All Stock Levels</option>
          <option value="in-stock">In Stock</option>
          <option value="low-stock">Low Stock</option>
          <option value="out-of-stock">Out of Stock</option>
        </select>

        {isAdmin() && selectedProducts.length > 0 && (
          <button className="btn btn-danger" onClick={handleBulkDelete}>
            Delete Selected ({selectedProducts.length})
          </button>
        )}
      </div>

      <div className="table-container">
        {loading ? (
          <div className="loading-spinner">
            <div className="spinner"></div>
          </div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">📦</span>
            <h3>No products found</h3>
            <p>Try adjusting your filters or add a new product</p>
            {isAdmin() && (
              <Link to="/products/new" className="btn btn-primary">
                Add Product
              </Link>
            )}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                {isAdmin() && (
                  <th>
                    <input
                      type="checkbox"
                      checked={selectedProducts.length === products.length && products.length > 0}
                      onChange={toggleSelectAll}
                    />
                  </th>
                )}
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Supplier</th>
                <th>Stock</th>
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map(product => {
                const status = getStockStatus(product)
                return (
                  <tr key={product.id}>
                    {isAdmin() && (
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedProducts.includes(product.id)}
                          onChange={() => toggleSelect(product.id)}
                        />
                      </td>
                    )}
                    <td>
                      <div className="product-cell">
                        {product.image_url ? (
                          <img src={product.image_url} alt={product.name} className="product-image" />
                        ) : (
                          <div className="product-image-placeholder">📦</div>
                        )}
                        <div>
                          <span className="product-name">{product.name}</span>
                          <span className="product-desc">{product.description?.substring(0, 30)}...</span>
                        </div>
                      </div>
                    </td>
                    <td><code className="sku-code">{product.sku}</code></td>
                    <td>
                      {product.categories && (
                        <span
                          className="category-badge"
                          style={{ backgroundColor: product.categories.color + '20', color: product.categories.color }}
                        >
                          {product.categories.name}
                        </span>
                      )}
                    </td>
                    <td>{product.suppliers?.name || '-'}</td>
                    <td>
                      <div className="stock-cell">
                        <span className="stock-value">{product.quantity}</span>
                        <span className="stock-unit">{product.unit}</span>
                      </div>
                    </td>
                    <td className="price-cell">${product.unit_price.toFixed(2)}</td>
                    <td>
                      <span className={`status-badge ${status.class}`}>
                        {status.label}
                      </span>
                    </td>
                    <td>
                      <div className="action-cell">
                        {isAdmin() && (
                          <>
                            <Link to={`/products/edit/${product.id}`} className="btn-icon" title="Edit">
                              ✏️
                            </Link>
                            <button
                              className="btn-icon danger"
                              onClick={() => handleDelete(product.id)}
                              title="Delete"
                            >
                              🗑️
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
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
