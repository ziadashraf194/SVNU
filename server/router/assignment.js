const express = require('express');
const Group = require('../models/Group');
const User = require('../models/User');
const Assignment = require('../models/Assignment');
const authMiddleware = require('../middleware/authentication');
const authorize = require('../middleware/authorize');
const multer = require('multer');
const path = require('path');
const upload = require('../middleware/upload');
const router = express.Router();

router.post('/',authMiddleware,authorize("admin"),upload.single("file"), async (req, res) => {

    try {

      const { title, description, codeTemplate, groupId } = req.body;

      if (!title || !groupId) {
        return res.status(400).json({
          status: "error",
          message: "required fields: title, groupId"
        });
      }

      const group = await Group.findOne({ _id: groupId , teacher: req.user._id });

      if (!group) {
        return res.status(404).json({
          status: "error",
          message: "Group not found."
        });
      }

      let fileUrl = null;

      if (req.file) {
        fileUrl = `/uploads/assignments/${req.file.filename}`;
      }

      const assignment = new Assignment({
        title,
        description,
        codeTemplate,
        fileUrl,
        group: groupId,
        createdBy: req.user._id
      });

      await assignment.save();

      res.status(201).json({
        status: "success",
        assignment
      });

    } catch (error) {
      console.error("Error creating assignment:", error);

      res.status(500).json({
        status: "error",
        message: "Failed to create assignment."
      });
    }
  }
);

router.put("/:assignmentId/submissions/:submissionId/review",authMiddleware,authorize("admin"),async (req, res) => {

 try {

  const { assignmentId, submissionId } = req.params;
  const { status, score, teacherNote } = req.body;

  const assignment = await Assignment.findById(assignmentId);

  if (!assignment) {
   return res.status(404).json({ message: "Assignment not found" });
  }

  const submission = assignment.submissions.id(submissionId);

  if (!submission) {
   return res.status(404).json({ message: "Submission not found" });
  }

  submission.status = status;
  submission.score = score;
  submission.teacherNote = teacherNote;
  submission.reviewedAt = new Date();

  await assignment.save();

  res.json({
   status: "success",
   submission
  });

 } catch (error) {

  res.status(500).json({
   status: "error",
   message: error.message
  });

 }
});

router.get("/:assignmentId/students-status", authMiddleware, authorize("admin"), async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.assignmentId)
      .populate({
        path: "group",
        populate: { path: "students", select: "name code role image groups" }
      })
      .populate("submissions.student");

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    const students = assignment.group?.students || [];
    const submittedIds = assignment.submissions.map(s => s.student?._id.toString()).filter(Boolean);

    const submitted = students.filter(s => submittedIds.includes(s._id.toString()));
    const notSubmitted = students.filter(s => !submittedIds.includes(s._id.toString()));

    // ✅ التعديل المهم: استخدام submission._id بدلاً من student._id
    const submittedWithStatus = submitted.map(s => {
      const submission = assignment.submissions.find(sub => sub.student?._id.toString() === s._id.toString());
      return {
        _id: submission._id,  // ✅ هذا هو submissionId الصحيح
        studentId: s._id,      // يمكنك الاحتفاظ بـ studentId إذا أردت
        name: s.name,
        code: s.code,
        image: s.image,
        status: submission?.status || "pending",
        teacherNote: submission?.teacherNote || "",
        score: submission?.score || 0,
        answerFileUrl: submission?.answerFileUrl || null,
        answerCode: submission?.answerCode || null,
        answerText: submission?.answerText || null,
      };
    });

    res.json({
      submitted: submittedWithStatus,
      notSubmitted
    });

  } catch (error) {
    console.error("Error fetching students status:", error);
    res.status(500).json({ message: error.message });
  }
});

router.get("/:assignmentId/search", authMiddleware, authorize("admin"), async (req, res) => {

 const { name } = req.query;

 const assignment = await Assignment.findById(req.params.assignmentId)
 .populate("submissions.student");

 const results = assignment.submissions.filter(s =>
  s.student.name.toLowerCase().includes(name.toLowerCase())
 );

 res.json(results);

});

router.get("/group/:groupId", authMiddleware, async (req, res) => {
  try {

    const assignments = await Assignment.find({
      group: req.params.groupId
    })
    .populate("createdBy", "name")
    .sort({ createdAt: -1 });

    res.json({
      status: "success",
      count: assignments.length,
      assignments
    });

  } catch (error) {

    res.status(500).json({
      status: "error",
      message: error.message
    });

  }
});

router.get("/:id", authMiddleware, async (req, res) => {

 try {

  const assignment = await Assignment.findById(req.params.id)
  .populate("createdBy", "name")
  .populate("submissions.student", "name");

  if (!assignment) {
   return res.status(404).json({
    status: "error",
    message: "Assignment not found"
   });
  }

  res.json({
   status: "success",
   assignment
  });

 } catch (error) {

  res.status(500).json({
   status: "error",
   message: error.message
  });

 }

});

router.patch("/:id",
authMiddleware,
authorize("admin"),
async (req, res) => {

 try {

  const { title, description, codeTemplate } = req.body;

  const assignment = await Assignment.findByIdAndUpdate(
   req.params.id,
   { title, description, codeTemplate },
   { new: true }
  );

  if (!assignment) {
   return res.status(404).json({
    status: "error",
    message: "Assignment not found"
   });
  }

  res.json({
   status: "success",
   assignment
  });

 } catch (error) {

  res.status(500).json({
   status: "error",
   message: error.message
  });

 }

});

router.post("/:assignmentId/submit", authMiddleware, upload.single("file"), async (req, res) => {
  try {
    // ✅ استقبال البيانات من FormData
    const { answerText, answerCode } = req.body;
    let answerFileUrl = null;

    if (req.file) {
      answerFileUrl = `/uploads/assignments/${req.file.filename}`;
    }

    const assignment = await Assignment.findById(req.params.assignmentId);

    if (!assignment) {
      return res.status(404).json({ status: "error", message: "Assignment not found" });
    }

    // تحقق أن الطالب لم يسلم مسبقًا
    const existingSubmission = assignment.submissions.find(
      s => s.student.toString() === req.user._id.toString()
    );

    if (existingSubmission) {
      return res.status(400).json({ status: "error", message: "لقد سلمت هذا الواجب مسبقًا" });
    }

    // أضف التسليم
    assignment.submissions.push({
      student: req.user._id,
      answerText,
      answerCode,
      answerFileUrl,
      submittedAt: new Date()
    });

    await assignment.save();

    res.status(201).json({ status: "success", message: "تم التسليم بنجاح" });

  } catch (error) {
    console.error("Error submitting assignment:", error);
    res.status(500).json({ status: "error", message: error.message });
  }
});


router.put("/:assignmentId/submission", authMiddleware, upload.single("file"), async (req, res) => {
  try {
    const { answerText, answerCode } = req.body;
    let answerFileUrl = null;

    if (req.file) {
      answerFileUrl = `/uploads/assignments/${req.file.filename}`;
    }

    const assignment = await Assignment.findById(req.params.assignmentId);

    if (!assignment) {
      return res.status(404).json({ status: "error", message: "Assignment not found" });
    }

    // البحث عن تسليم الطالب
    const submission = assignment.submissions.find(
      s => s.student.toString() === req.user._id.toString()
    );

    if (!submission) {
      return res.status(404).json({ status: "error", message: "لم تقم بتسليم هذا الواجب بعد" });
    }

    // التحقق من إمكانية التعديل (فقط إذا لم يتم التصحيح)
    if (submission.status !== 'pending') {
      return res.status(403).json({ 
        status: "error", 
        message: "لا يمكن تعديل التسليم بعد التصحيح" 
      });
    }

    // تحديث التسليم
    submission.answerText = answerText || submission.answerText;
    submission.answerCode = answerCode || submission.answerCode;
    submission.answerFileUrl = answerFileUrl || submission.answerFileUrl;
    submission.submittedAt = new Date(); // تحديث وقت التسليم

    await assignment.save();

    res.status(200).json({ 
      status: "success", 
      message: "تم تحديث التسليم بنجاح",
      submission 
    });

  } catch (error) {
    console.error("Error updating submission:", error);
    res.status(500).json({ status: "error", message: error.message });
  }
});


router.get('/:id/my-submission', authMiddleware, async (req, res) => {
    try {
        const assignment = await Assignment.findById(req.params.id);
        
        if (!assignment) {
            return res.status(404).json({
                status: "error",
                message: "Assignment not found"
            });
        }

        const submission = assignment.submissions.find(
            s => s.student.toString() === req.user._id.toString()
        );

        res.json({
            status: "success",
            submission: submission || null
        });

    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// ===== endpoints خاصة بالطالب =====

// جلب إحصائيات واجبات الطالب في مجموعة معينة
router.get("/student/:groupId/stats", authMiddleware, async (req, res) => {
  try {
    const studentId = req.user._id;
    const groupId = req.params.groupId;

    // جلب جميع واجبات المجموعة
    const assignments = await Assignment.find({ group: groupId })
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });

    // إحصائيات الطالب
    const stats = {
      total: assignments.length,
      solved: 0,
      pending: 0,
      wrong: 0,
      notSubmitted: 0,
      averageScore: 0,
      assignments: []
    };

    let totalScore = 0;
    let scoredCount = 0;

    // تحليل كل واجب
    assignments.forEach(assignment => {
      // البحث عن تسليم الطالب في هذا الواجب
      const submission = assignment.submissions.find(
        s => s.student.toString() === studentId.toString()
      );

      const assignmentData = {
        _id: assignment._id,
        title: assignment.title,
        description: assignment.description,
        createdAt: assignment.createdAt,
        createdBy: assignment.createdBy,
        fileUrl: assignment.fileUrl,
        submission: submission ? {
          status: submission.status,
          score: submission.score,
          teacherNote: submission.teacherNote,
          submittedAt: submission.submittedAt,
          answerCode: submission.answerCode,
          answerText: submission.answerText,
          answerFileUrl: submission.answerFileUrl
        } : null
      };

      if (!submission) {
        // لم يسلم
        stats.notSubmitted++;
        assignmentData.status = "not-submitted";
      } else {
        // سلم
        if (submission.status === "correct") {
          stats.solved++;
          assignmentData.status = "correct";
          if (submission.score) {
            totalScore += submission.score;
            scoredCount++;
          }
        } else if (submission.status === "wrong") {
          stats.wrong++;
          assignmentData.status = "wrong";
          if (submission.score) {
            totalScore += submission.score;
            scoredCount++;
          }
        } else if (submission.status === "pending") {
          stats.pending++;
          assignmentData.status = "pending";
        }
      }

      stats.assignments.push(assignmentData);
    });

    // حساب متوسط الدرجات
    if (scoredCount > 0) {
      stats.averageScore = Math.round((totalScore / scoredCount) * 100) / 100;
    }

    res.json({
      status: "success",
      stats
    });

  } catch (error) {
    console.error("Error fetching student stats:", error);
    res.status(500).json({
      status: "error",
      message: error.message
    });
  }
});

// جلب تفاصيل واجب معين للطالب مع تسليمه
router.get("/student/details", authMiddleware, async (req, res) => {
  try {
    const studentId = req.user._id;

    // 1. جلب كل المجموعات التي الطالب مشترك فيها
    const groups = await Group.find({ students: studentId })
      .populate('teacher', 'name email')
      .lean();

    if (!groups || groups.length === 0) {
      return res.status(200).json({
        status: "success",
        groups: [],
        assignments: [],
        submissions: {},
        stats: {
          totalGroups: 0,
          totalAssignments: 0,
          correct: 0,
          wrong: 0,
          pending: 0,
          notSubmitted: 0,
          averageScore: 0
        }
      });
    }

    // 2. جلب كل الواجبات لكل المجموعات
    const groupIds = groups.map(g => g._id);
    const assignments = await Assignment.find({ group: { $in: groupIds } })
      .populate('createdBy', 'name')
      .populate('group', 'name teacher')
      .sort({ createdAt: -1 })
      .lean();

    // 3. إنشاء خريطة للـ submissions
    const submissionsMap = {};
    const stats = {
      totalGroups: groups.length,
      totalAssignments: assignments.length,
      correct: 0,
      wrong: 0,
      pending: 0,
      notSubmitted: 0,
      averageScore: 0,
      totalScore: 0,
      scoredCount: 0
    };

    // 4. معالجة كل واجب وإحصائياته
    const processedAssignments = assignments.map(assignment => {
      // البحث عن تسليم الطالب في هذا الواجب
      const submission = assignment.submissions?.find(
        s => s.student && s.student.toString() === studentId.toString()
      );

      // تحديث الإحصائيات
      if (!submission) {
        stats.notSubmitted++;
      } else {
        // إزالة بيانات الطالب من الـ submission للخصوصية
        const { student, ...submissionData } = submission;
        
        // تحديث الإحصائيات حسب الحالة
        if (submission.status === 'correct') {
          stats.correct++;
          if (submission.score) {
            stats.totalScore += submission.score;
            stats.scoredCount++;
          }
        } else if (submission.status === 'wrong') {
          stats.wrong++;
          if (submission.score) {
            stats.totalScore += submission.score;
            stats.scoredCount++;
          }
        } else if (submission.status === 'pending') {
          stats.pending++;
        }

        // تخزين الـ submission في الخريطة
        submissionsMap[assignment._id] = {
          ...submissionData,
          submittedAt: submission.submittedAt
        };

        return {
          ...assignment,
          submissions: undefined, // إزالة قائمة التسليمات كلها
          hasSubmission: true,
          submissionStatus: submission.status,
          submissionId: submission._id
        };
      }

      return {
        ...assignment,
        submissions: undefined,
        hasSubmission: false,
        submissionStatus: 'not-submitted'
      };
    });

    // 5. حساب متوسط الدرجات
    if (stats.scoredCount > 0) {
      stats.averageScore = Math.round((stats.totalScore / stats.scoredCount) * 100) / 100;
    }

    // 6. إحصائيات لكل مجموعة
    const groupsWithStats = groups.map(group => {
      const groupAssignments = processedAssignments.filter(
        a => a.group._id.toString() === group._id.toString()
      );
      
      const groupStats = {
        total: groupAssignments.length,
        correct: groupAssignments.filter(a => a.submissionStatus === 'correct').length,
        wrong: groupAssignments.filter(a => a.submissionStatus === 'wrong').length,
        pending: groupAssignments.filter(a => a.submissionStatus === 'pending').length,
        notSubmitted: groupAssignments.filter(a => a.submissionStatus === 'not-submitted').length
      };

      return {
        ...group,
        stats: groupStats
      };
    });

    // 7. إرسال الرد
    res.json({
      status: "success",
      groups: groupsWithStats,
      assignments: processedAssignments,
      submissions: submissionsMap,
      stats: {
        totalGroups: stats.totalGroups,
        totalAssignments: stats.totalAssignments,
        correct: stats.correct,
        wrong: stats.wrong,
        pending: stats.pending,
        notSubmitted: stats.notSubmitted,
        averageScore: stats.averageScore
      }
    });

  } catch (error) {
    console.error("Error fetching student details:", error);
    res.status(500).json({
      status: "error",
      message: error.message
    });
  }
});
module.exports = router;
