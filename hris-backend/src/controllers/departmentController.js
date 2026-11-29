const pool = require('../config/database');

/**
 * @route   GET /api/departments
 * @desc    Mengambil semua data departemen
 * @access  Private (Login)
 */
exports.getAllDepartments = async (req, res) => {
  let connection;
  try {
    connection = await pool.getConnection();
    const [rows] = await connection.execute(
      "SELECT id, name FROM departments ORDER BY name ASC"
    );
    
    res.status(200).json({
      success: true,
      data: rows
    });

  } catch (error) {
    console.error('Error saat getAllDepartments:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Terjadi kesalahan pada server' 
    });
  } finally {
    if (connection) connection.release();
  }
};