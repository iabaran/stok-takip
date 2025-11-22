import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Filter, X, TrendingUp, TrendingDown, Edit2, Trash2, Eye } from 'lucide-react';
import StockMovementDetail from './StockMovementDetail';

interface Product {
  id: string;
  name: string;
  unit: string;
}

interface Client {
  id: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
}

interface StockMovement {
  id: string;
  product_id: string;
  products: { name: string; unit: string };
  client_id: string | null;
  clients: { first_name: string | null; last_name: string | null; company: string | null } | null;
  movement_type: string;
  quantity: number;
  unit_price: number | null;
  total_price: number | null;
  supplier: string | null;
  entry_date: string;
  created_at: string;
}

export default function StockMovements() {
  const { user } = useAuth();
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterProduct, setFilterProduct] = useState<string>('all');
  const [filterClient, setFilterClient] = useState<string>('all');
  const [editingMovement, setEditingMovement] = useState<StockMovement | null>(null);
  const [selectedMovementId, setSelectedMovementId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    product_id: '',
    client_id: '',
    movement_type: 'giriş',
    quantity: '',
    unit_price: '',
    supplier: '',
    entry_date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadData();
  }, []);

  if (selectedMovementId) {
    return <StockMovementDetail movementId={selectedMovementId} onBack={() => setSelectedMovementId(null)} />;
  }

  const loadData = async () => {
    try {
      const [movementsRes, productsRes, clientsRes] = await Promise.all([
        supabase
          .from('stock_movements')
          .select('*, products(name, unit), clients(first_name, last_name, company)')
          .order('entry_date', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('products').select('*').order('name'),
        supabase.from('clients').select('*').order('company'),
      ]);

      if (movementsRes.error) throw movementsRes.error;
      if (productsRes.error) throw productsRes.error;
      if (clientsRes.error) throw clientsRes.error;

      setMovements(movementsRes.data || []);
      setProducts(productsRes.data || []);
      setClients(clientsRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.product_id) {
      alert('Lütfen bir ürün seçin');
      return;
    }

    try {
      const quantity = parseFloat(formData.quantity);
      const unitPrice = formData.unit_price ? parseFloat(formData.unit_price) : null;
      const totalPrice = unitPrice ? quantity * unitPrice : null;

      if (editingMovement) {
        const { error } = await supabase
          .from('stock_movements')
          .update({
            product_id: formData.product_id,
            client_id: formData.client_id || null,
            movement_type: formData.movement_type,
            quantity,
            unit_price: unitPrice,
            total_price: totalPrice,
            supplier: formData.supplier || null,
            entry_date: formData.entry_date,
          })
          .eq('id', editingMovement.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('stock_movements').insert([
          {
            product_id: formData.product_id,
            client_id: formData.client_id || null,
            movement_type: formData.movement_type,
            quantity,
            unit_price: unitPrice,
            total_price: totalPrice,
            supplier: formData.supplier || null,
            entry_date: formData.entry_date,
            created_by: user?.id,
          },
        ]);

        if (error) throw error;
      }

      closeModal();
      loadData();
    } catch (error) {
      console.error('Error saving movement:', error);
      alert('Hareket kaydedilirken hata oluştu');
    }
  };

  const handleEdit = (movement: StockMovement) => {
    setEditingMovement(movement);
    setFormData({
      product_id: movement.product_id,
      client_id: movement.client_id || '',
      movement_type: movement.movement_type,
      quantity: movement.quantity.toString(),
      unit_price: movement.unit_price ? movement.unit_price.toString() : '',
      supplier: movement.supplier || '',
      entry_date: movement.entry_date,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bu hareketi silmek istediğinizden emin misiniz?')) return;

    try {
      const { error } = await supabase.from('stock_movements').delete().eq('id', id);

      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting movement:', error);
      alert('Hareket silinirken hata oluştu');
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingMovement(null);
    setFormData({
      product_id: '',
      client_id: '',
      movement_type: 'giriş',
      quantity: '',
      unit_price: '',
      supplier: '',
      entry_date: new Date().toISOString().split('T')[0],
    });
  };

  const getClientDisplay = (movement: StockMovement) => {
    if (!movement.clients) return '-';
    const { first_name, last_name, company } = movement.clients;
    if (company) return company;
    return `${first_name || ''} ${last_name || ''}`.trim() || 'İsimsiz';
  };

  const filteredMovements = movements.filter((m) => {
    if (filterType !== 'all' && m.movement_type !== filterType) return false;
    if (filterProduct !== 'all' && m.product_id !== filterProduct) return false;
    if (filterClient !== 'all' && m.client_id !== filterClient) return false;
    return true;
  });

  if (loading) {
    return <div className="text-center py-8">Yükleniyor...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Stok Hareketleri</h2>
          <p className="text-slate-600">Giriş ve çıkış kayıtlarını takip edin</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition"
        >
          <Plus className="w-4 h-4" />
          Yeni Hareket
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setFilterType('all')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition whitespace-nowrap ${
              filterType === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-4 h-4" />
            Tümü
          </button>
          <button
            onClick={() => setFilterType('giriş')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition whitespace-nowrap ${
              filterType === 'giriş'
                ? 'bg-green-500 text-white'
                : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Giriş
          </button>
          <button
            onClick={() => setFilterType('çıkış')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition whitespace-nowrap ${
              filterType === 'çıkış'
                ? 'bg-red-500 text-white'
                : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <TrendingDown className="w-4 h-4" />
            Çıkış
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <select
              value={filterProduct}
              onChange={(e) => setFilterProduct(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent bg-white"
            >
              <option value="all">Tüm Ürünler</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <select
              value={filterClient}
              onChange={(e) => setFilterClient(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent bg-white"
            >
              <option value="all">Tüm Müşteriler</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.company || `${client.first_name || ''} ${client.last_name || ''}`.trim()}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filteredMovements.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
          <p className="text-slate-600">Henüz hareket kaydı bulunmuyor</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Tarih</th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Ürün</th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Müşteri</th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Tip</th>
                  <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">Miktar</th>
                  <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">Birim Fiyat</th>
                  <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">Toplam</th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-slate-700">Tedarikçi</th>
                  <th className="text-right py-3 px-6 text-sm font-semibold text-slate-700">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.map((movement) => (
                  <tr key={movement.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                    <td className="py-4 px-6 text-slate-900">
                      {new Date(movement.entry_date).toLocaleDateString('tr-TR')}
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-slate-900">{movement.products.name}</div>
                      <div className="text-sm text-slate-500">{movement.products.unit}</div>
                    </td>
                    <td className="py-4 px-6 text-slate-600">{getClientDisplay(movement)}</td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                          movement.movement_type === 'giriş'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {movement.movement_type === 'giriş' ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        {movement.movement_type}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right text-slate-900 font-medium">
                      {Number(movement.quantity).toFixed(2)}
                    </td>
                    <td className="py-4 px-6 text-right text-slate-600">
                      {movement.unit_price ? `₺${Number(movement.unit_price).toFixed(2)}` : '-'}
                    </td>
                    <td className="py-4 px-6 text-right text-slate-900 font-medium">
                      {movement.total_price ? `₺${Number(movement.total_price).toFixed(2)}` : '-'}
                    </td>
                    <td className="py-4 px-6 text-slate-600">{movement.supplier || '-'}</td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setSelectedMovementId(movement.id)}
                          className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition"
                          title="Detayları Görüntüle"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(movement)}
                          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
                          title="Düzenle"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(movement.id)}
                          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                          title="Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900">
                {editingMovement ? 'Hareketi Düzenle' : 'Yeni Stok Hareketi'}
              </h3>
              <button onClick={closeModal} className="text-slate-600 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Ürün</label>
                <select
                  value={formData.product_id}
                  onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  required
                >
                  <option value="">Ürün seçin</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Müşteri (Opsiyonel)
                </label>
                <select
                  value={formData.client_id}
                  onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                >
                  <option value="">Müşteri seçin</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.company || `${client.first_name || ''} ${client.last_name || ''}`.trim()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Hareket Tipi</label>
                <select
                  value={formData.movement_type}
                  onChange={(e) => setFormData({ ...formData, movement_type: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  required
                >
                  <option value="giriş">Giriş</option>
                  <option value="çıkış">Çıkış</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Miktar</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Birim Fiyat (Opsiyonel)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.unit_price}
                  onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  placeholder="0.00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Tedarikçi (Opsiyonel)
                </label>
                <input
                  type="text"
                  value={formData.supplier}
                  onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  placeholder="Firma adı"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Tarih</label>
                <input
                  type="date"
                  value={formData.entry_date}
                  onChange={(e) => setFormData({ ...formData, entry_date: e.target.value })}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  required
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition"
                >
                  {editingMovement ? 'Güncelle' : 'Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
