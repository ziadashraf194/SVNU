const express = require('express');
const Group = require('../models/Group');
const User = require('../models/User');
const authMiddleware = require('../middleware/authentication');
const authorize = require('../middleware/authorize');
const router = express.Router();


router.post('/',authMiddleware,authorize("admin"), async (req, res) => {
    try {
        const { name , description } = req.body; 
          if (!name) {
            return res.status(400).json({ status: "error", message: "required field: name" });
        }
      group = new Group({
        name,
        description,
        teacher: req.user._id
      });

      await group.save();
      res.status(201).json({ status: "success", group });

    }catch (error) {
        console.error('Error creating group:', error);
        res.status(500).json({ status: "error", message: "An error occurred while creating the group." });
    } });
    
router.post('/add', authMiddleware, async (req, res) => {
    try {
        const { groupId, studentsId } = req.body;

        const group = await Group.findOne({ _id: groupId });
        if (!group) {
            return res.status(404).json({ status: "error", message: "Group not found." });
        }

        const studentsIdsArray = Array.isArray(studentsId) ? studentsId : [studentsId];

        studentsIdsArray.forEach(id => {
            if (!group.students.some(studentId => studentId.equals(id))) {
                group.students.push(id);
            }
        });

        await group.save();

        res.status(200).json({ status: "success", message: "Students added to group successfully." });

    } catch (error) {
        console.error('Error adding student to group:', error);
        res.status(500).json({ status: "error", message: "An error occurred while adding student to group." });
    }
});

router.post('/add/:id', authMiddleware, async (req, res) => {
    try {
        const  groupId =req.body.id;
      studentsId = req.user._id
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ status: "error", message: "Group not found." });
        }

        const studentsIdsArray = Array.isArray(studentsId) ? studentsId : [studentsId];

        studentsIdsArray.forEach(id => {
            if (!group.students.some(studentId => studentId.equals(id))) {
                group.students.push(id);
            }
        });

        await group.save();

        res.status(200).json({ status: "success", message: "Students added to group successfully." });

    } catch (error) {
        console.error('Error adding student to group:', error);
        res.status(500).json({ status: "error", message: "An error occurred while adding student to group." });
    }
});

router.get('/',authMiddleware,authorize("admin"), async (req, res) => {
    try {
        const groups = await Group.find({ teacher: req.user._id });
        res.status(200).json({ status: "success", groups });
    } catch (error) {
        console.error('Error fetching groups:', error);
        res.status(500).json({ status: "error", message: "An error occurred while fetching groups." });
    }
})



router.get('/:id',authMiddleware,authorize("admin"), async (req, res) => {
    try {
        const group = await Group.findOne({ _id: req.params.id, teacher: req.user._id }).populate('students', 'name code ');
        if (!group) {
            return res.status(404).json({ status: "error", message: "Group not found." });
        }

        res.status(200).json({ status: "success", group });
    } catch (error) {
        console.error('Error fetching groups:', error);
        res.status(500).json({ status: "error", message: "An error occurred while fetching groups." });
    }
})

router.put('/:id',authMiddleware,authorize("admin"), async (req, res) => {
    try {
        const { name, description } = req.body;
        const group = await Group.findOneAndUpdate(
            { _id: req.params.id, teacher: req.user._id },
            { name, description }
          
        );
        if (!group) {
            return res.status(404).json({ status: "error", message: "Group not found." });
        }

        res.status(200).json({ status: "success", group });
    } catch (error) {
        console.error('Error updating group:', error);
        res.status(500).json({ status: "error", message: "An error occurred while updating the group." });
    }
});

router.delete('/:id/remove-student', authMiddleware,authorize("admin"), async (req, res) => {
    try {
        const groupId = req.params.id;
        const { studentId } = req.body; 

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ status: "error", message: "Group not found." });
        }

        if (!group.students.some(id => id.equals(studentId))) {
            return res.status(400).json({ status: "error", message: "Student is not in the group." });
        }

        group.students = group.students.filter(id => !id.equals(studentId));
        await group.save();

        res.status(200).json({ status: "success", message: "تم إزالة الطالب بنجاح", group });

    } catch (error) {
        console.error('Error removing student from group:', error);
        res.status(500).json({ status: "error", message: "حدث خطأ في إزالة الطالب من المجموعة." });
    }
});

router.delete('/:id',authMiddleware,authorize("admin"), async (req, res) => {
    try {
        const group = await Group.findOneAndDelete({ _id: req.params.id, teacher: req.user._id });
        if (!group) {
            return res.status(404).json({ status: "error", message: "Group not found." });
        }

        res.status(200).json({ status: "success", message: "Group deleted successfully." });
    } catch (error) {
        console.error('Error deleting group:', error);
        res.status(500).json({ status: "error", message: "An error occurred while deleting the group." });
    }
});


router.get('/std/:id',authMiddleware, async (req, res) => {
    try {
        const groups = await Group.find({ students: req.params.id }).select().populate('teacher', 'name');
        res.status(200).json({ status: "success", groups });
    } catch (error) {
        console.error('Error fetching groups:', error);
        res.status(500).json({ status: "error", message: "An error occurred while fetching groups." });
    }
})

router.get('/std',authMiddleware, async (req, res) => {
    try {
        const groups = await Group.find({ students: req.user._id });
        res.status(200).json({ status: "success", groups });
    } catch (error) {
        console.error('Error fetching groups:', error);
        res.status(500).json({ status: "error", message: "An error occurred while fetching groups." });
    }
})

router.get('/details/:id', authMiddleware, async (req, res) => {
    try {
        const group = await Group.findById(req.params.id)
            .populate('teacher', 'name email')
            .populate('students', 'name code image');
        
        if (!group) {
            return res.status(404).json({ 
                status: "error", 
                message: "Group not found" 
            });
        }

        // التحقق من أن الطالب مشترك في المجموعة
        if (!group.students.some(s => s._id.toString() === req.user._id.toString())) {
            return res.status(403).json({ 
                status: "error", 
                message: "You are not a member of this group" 
            });
        }

        res.status(200).json({ 
            status: "success", 
            group 
        });
    } catch (error) {
        console.error('Error fetching group details:', error);
        res.status(500).json({ 
            status: "error", 
            message: "An error occurred while fetching group details" 
        });
    }
}); 


module.exports = router;