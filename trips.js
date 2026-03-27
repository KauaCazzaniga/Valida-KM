const express = require('express');
const router = express.Router();
const Trip = require('./Trip');
const { validateRoute } = require('./routesService');

const KM_RATE = parseFloat(process.env.KM_RATE || 0.70); // R$/km

// POST /api/trips - Registrar nova viagem
router.post('/', async (req, res) => {
  try {
    const {
      technicianName,
      technicianId,
      originAddress,
      destinationAddress,
      originPlaceId,
      destinationPlaceId,
      kmInformed,
      notes
    } = req.body;

    // Validações básicas
    if (!technicianName || !technicianId || !originAddress || !destinationAddress || !kmInformed) {
      return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
    }
    const kmInformedNum = Number(kmInformed);
    if (!Number.isFinite(kmInformedNum) || kmInformedNum <= 0) {
      return res.status(400).json({ error: 'KM informado deve ser maior que zero.' });
    }

    // Calcular rota real via Google Routes API
    const routeData = await validateRoute({
      originAddress,
      destinationAddress,
      originPlaceId,
      destinationPlaceId
    });
    const kmCalculatedNum = Number(routeData.distanceKm);
    if (!Number.isFinite(kmCalculatedNum) || kmCalculatedNum <= 0) {
      return res.status(502).json({ error: 'Nao foi possivel calcular a rota (distancia invalida).' });
    }

    // Criar registro
    const trip = new Trip({
      technicianName,
      technicianId,
      origin: {
        address: routeData.origin.address || originAddress,
        placeId: routeData.origin.placeId,
        coordinates: routeData.origin.coordinates || undefined
      },
      destination: {
        address: routeData.destination.address || destinationAddress,
        placeId: routeData.destination.placeId,
        coordinates: routeData.destination.coordinates || undefined
      },
      kmInformed: kmInformedNum,
      kmCalculated: kmCalculatedNum,
      reimbursementValue: parseFloat((kmInformedNum * KM_RATE).toFixed(2)),
      notes: notes || ''
    });

    await trip.save();

    res.status(201).json({
      success: true,
      trip: {
        id: trip._id,
        technicianName: trip.technicianName,
        technicianId: trip.technicianId,
        origin: trip.origin.address,
        destination: trip.destination.address,
        kmInformed: trip.kmInformed,
        kmCalculated: trip.kmCalculated,
        kmDifference: trip.kmDifference,
        status: trip.status,
        reimbursementValue: trip.reimbursementValue,
        durationMin: routeData.durationMin,
        createdAt: trip.createdAt
      }
    });
  } catch (error) {
    console.error('Erro ao registrar viagem:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/trips - Listar todas as viagens (com filtros)
router.get('/', async (req, res) => {
  try {
    const { status, technicianId, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (technicianId) filter.technicianId = technicianId;

    const total = await Trip.countDocuments(filter);
    const trips = await Trip.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      trips
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/trips/stats - Estatísticas do painel
router.get('/stats', async (req, res) => {
  try {
    const [total, approved, audit, totalKm] = await Promise.all([
      Trip.countDocuments(),
      Trip.countDocuments({ status: 'APROVADO' }),
      Trip.countDocuments({ status: 'AUDITORIA' }),
      Trip.aggregate([{ $group: { _id: null, totalKm: { $sum: '$kmInformed' }, totalReimbursement: { $sum: '$reimbursementValue' } } }])
    ]);

    res.json({
      total,
      approved,
      audit,
      totalKm: totalKm[0]?.totalKm?.toFixed(1) || 0,
      totalReimbursement: totalKm[0]?.totalReimbursement?.toFixed(2) || 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/trips/:id - Detalhes de uma viagem
router.get('/:id', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Viagem não encontrada.' });
    res.json(trip);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH /api/trips/:id/status - Atualizar status (auditoria manual)
router.patch('/:id/status', async (req, res) => {
  try {
    const { status, notes } = req.body;
    if (!['APROVADO', 'AUDITORIA', 'REJEITADO'].includes(status)) {
      return res.status(400).json({ error: 'Status inválido.' });
    }

    const trip = await Trip.findByIdAndUpdate(
      req.params.id,
      { status, notes },
      { new: true }
    );

    if (!trip) return res.status(404).json({ error: 'Viagem não encontrada.' });
    res.json({ success: true, trip });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
