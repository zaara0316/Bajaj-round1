const { buildHierarchies } = require('../utils/treeUtils');

exports.processTree = (req, res) => {
  try {
    const { data } = req.body;

    if (!data || !Array.isArray(data)) {
      return res.status(400).json({
        success: false,
        message: "Invalid input. Expected an array of strings in 'data' field."
      });
    }

    const result = buildHierarchies(data);

    // Identity fields as per requirements
    const response = {
      user_id: "zaaraalladin_16032005",
      email_id: "zaara_alladin@srmap.edu.in",
      college_roll_number: "AP23110011033",
      ...result
    };

    res.json(response);
  } catch (error) {
    console.error("Error processing tree:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};
