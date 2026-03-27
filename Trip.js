const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
  technicianName: {
    type: String,
    required: true,
    trim: true
  },
  technicianId: {
    type: String,
    required: true,
    trim: true
  },
  origin: {
    address: { type: String, required: true },
    placeId: { type: String },
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  destination: {
    address: { type: String, required: true },
    placeId: { type: String },
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  kmInformed: {
    type: Number,
    required: true,
    min: 0
  },
  kmCalculated: {
    type: Number,
    required: true
  },
  kmDifference: {
    type: Number // percentual de diferença
  },
  status: {
    type: String,
    enum: ['APROVADO', 'AUDITORIA', 'REJEITADO'],
    default: 'APROVADO'
  },
  reimbursementValue: {
    type: Number,
    default: 0
  },
  notes: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Calcula a diferença percentual antes de salvar
tripSchema.pre('save', function(next) {
  const diff = ((this.kmInformed - this.kmCalculated) / this.kmCalculated) * 100;
  this.kmDifference = parseFloat(diff.toFixed(2));

  if (diff > 20) {
    this.status = 'AUDITORIA';
  } else if (diff < -30) {
    // Se informou muito menos do que o real (possível erro)
    this.status = 'AUDITORIA';
  } else {
    this.status = 'APROVADO';
  }

  next();
});

module.exports = mongoose.model('Trip', tripSchema);
