import Agent from "../models/agent.model.js";
import FAQ from "../models/faq.model.js";
import Document from "../models/document.model.js";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";

// Create a New AI Agent
export const createAgentController = async (req, res) => {
    try{

        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body"
            });
        }

        const {
            name,
            description,
            type,
            agentRole,
            instructions,
            selectedFaqs,
            selectedDocuments,
            avatar,
            primaryColor,
            welcomeMessage,
            widgetPosition,
        } = req.body;

        if (
            typeof name !== "string" || !name.trim() ||
            typeof description !== "string" || !description.trim() ||
            typeof agentRole !== "string" || !agentRole.trim() ||
            typeof instructions !== "string" || !instructions.trim()
        ) {
            return res.status(400).json(
                {
                    success: false,
                    message: "Please provide all required agent fields"
                }
            );
        }

        const allowedTypes = ["support", "sales", "faq"];

        if (!allowedTypes.includes(type)){
            return res.status(400).json({
                success: false,
                message: "Invalid Agent type"
            });
        }

        if (
            !Array.isArray(selectedFaqs) ||
            !Array.isArray(selectedDocuments)
        ) {
            return res.status(400).json({
                success: false,
                message: "FAQ and document selections must be arrays"
            });
        }

        if (selectedFaqs.length === 0 && selectedDocuments.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Select atleast one FAQ or Document"
            });
        }

        const hasInvalidSelection = [...selectedFaqs, ...selectedDocuments].some(
            (id) => typeof id !=="string" || !id.trim()
        );

        if (hasInvalidSelection) {
            return res.status(400).json({
                success: false,
                message: "Invalid FAQ or document selection"
            });
        }

        const faqsCount = await FAQ.countDocuments({
            _id: { $in: selectedFaqs },
            companyId: req.user.companyId
        });

        if (faqsCount !== selectedFaqs.length) {
            return res.status(400).json({
                success: false,
                message: "One or more selected FAQs are invalid or do not belong to your company"
            });
        }

        const documentsCount = await Document.countDocuments({
            _id: { $in: selectedDocuments },
            companyId: req.user.companyId
        }); 

        if (documentsCount !== selectedDocuments.length) {  
            return res.status(400).json({
                success: false,
                message: "One or more selected documents are invalid or do not belong to your company"
            });
        }

        const allowedAvatars = ["🤖", "💬", "🎧", "✨"];

        const allowedColors = [
            "#7546DB",
            "#16A34A",
            "#2563EB",
            "#DB2777",
            "#EA580C",
        ];

        const allowedPositions = ["bottom-right", "bottom-left"];

        if (avatar !== undefined && 
            (typeof avatar !== "string" || (avatar && !allowedAvatars.includes(avatar)))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid avatar selection"
            });
        }

        if ( 
            primaryColor !== undefined && 
            (typeof primaryColor !== "string" || !allowedColors.includes(primaryColor))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid primary color"
            });
        }

        if (
            widgetPosition !== undefined && 
            (typeof widgetPosition !== "string" || !allowedPositions.includes(widgetPosition))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid widget position"
            });
        }

        if (
            welcomeMessage !== undefined && 
            typeof welcomeMessage !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Welcome message must be a string"
            });
        }

        const agent = await Agent.create({
            name,
            description,
            type,
            agentRole,
            instructions,
            selectedFaqs,
            selectedDocuments,
            avatar,
            primaryColor,
            welcomeMessage,
            widgetPosition,
            widgetKey: `fp_${randomBytes(24).toString("hex")}`,
            companyId: req.user.companyId
        });

        return res.status(201).json({
            success: true,
            message: "Agent Created Successfully",
            agent
        });

    } catch (error) {
        console.error("Create Agent Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to create Agent"
        });
    }
};

// Get all AI Agent

export const getAllAgentController = async (req, res) => {
    try {
        const agents = await Agent.find({
            companyId: req.user.companyId   
        });

        for (const agent of agents) {
            if (!agent.widgetKey) {
                agent.widgetKey = `fp_${randomBytes(24).toString("hex")}`;
                await agent.save();
            }
        }

        return res.status(200).json({
            success: true,
            message: "Agent Fetched Successfully",
            agents
        });
    } catch(error){
        console.error("Get all Agents Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch Agents"
        });
    }
}

// Use: Get Agent by id:
// Method : GET
// /api/agents/:agentId

export const getAgentByIdController = async (req, res) => {
    try {
        const { agentId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(agentId)) {
            return res.status(400).json({
                success: false,
                message: "Ivalid Agent ID"
            });
        }

        const agent = await Agent.findOne({
            _id: agentId,
            companyId: req.user.companyId
        });

        if (!agent) {
            return res.status(404).json({
                success: false,
                message: "Agent not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Agent Fetch Successfully",
            agent
        });

    } catch(error) {
        console.error("Get Agent By ID error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch Agent"
        });
    }
};

// Use: to update agent 
// Method: PUT
// /api/agents/:agentId
export const updateAgentController = async (req, res) => {
    try {
        const { agentId } = req.params;
        const updateData = req.body;

        if (!mongoose.Types.ObjectId.isValid(agentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Agent ID"
            });
        }

        if (
            !updateData || 
            typeof updateData !== "object" ||
            Array.isArray(updateData) ||
            Object.keys(updateData).length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid update data"
            });
        }

        const allowedFields = [
            "name",
            "type",
            "description",      
            "agentRole",
            "instructions",
            "selectedFaqs",
            "selectedDocuments",
            "avatar",
            "primaryColor",
            "welcomeMessage",
            "widgetPosition",
            "status"
        ];

        const invalidFields = Object.keys(updateData).filter(
            (field) => !allowedFields.includes(field)
        );

        if (invalidFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid update fields"
            });
        }

        if (
            updateData.type !== undefined && 
            !["support", "sales", "faq"].includes(updateData.type)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid Agent type"
            });
        }

        if (
            updateData.status !== undefined &&
            !["Active", "Draft", "Paused"].includes(updateData.status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid Agent status"
            });
        }

        const stringFields = [
            "name",
            "description",
            "agentRole",
            "instructions",
            "avatar",
            "primaryColor",
            "welcomeMessage",
            "widgetPosition"
        ];

        const requiredTextFields = [
            "name",
            "description",
            "agentRole",
            "instructions"
        ]

        for (const field of stringFields) {
            if (
                updateData[field] !== undefined &&
                typeof updateData[field] !== "string"
            ) {
                return res.status(400).json({
                    success: false,
                    message: `${field} must be a string`
                });
            }
        }

        for (const field of requiredTextFields) {
            if (
                updateData[field] !== undefined &&
                !updateData[field].trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message: `${field} cannot be empty`
                });
            }
        }

        const allowedAvatars = ["🤖", "💬", "🎧", "✨"];

        const allowedColors = [
            "#7546DB",
            "#16A34A",
            "#2563EB",
            "#DB2777",
            "#EA580C"
        ];

        const allowedPositions = ["bottom-right", "bottom-left"];

        if (
            updateData.avatar !== undefined &&
            updateData.avatar !== "" &&
            !allowedAvatars.includes(updateData.avatar)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid avatar selection"
            });
        }

        if (
            updateData.primaryColor !== undefined &&
            !allowedColors.includes(updateData.primaryColor)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid primary color"
            });
        }

        if (
            updateData.widgetPosition !== undefined &&
            !allowedPositions.includes(updateData.widgetPosition)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid widget position"
            });
        }

        if (
            updateData.selectedFaqs !== undefined &&
            (
                !Array.isArray(updateData.selectedFaqs) ||
                updateData.selectedFaqs.some(
                    (id) => typeof id !== "string" || !id.trim()
                )
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid FAQ selection"
            });
        }

        if (updateData.selectedFaqs !== undefined) {
            const faqsCount = await FAQ.countDocuments({
                _id: { $in: updateData.selectedFaqs },
                companyId: req.user.companyId
            });

            if (faqsCount !== updateData.selectedFaqs.length) {
                return res.status(400).json({
                    success: false,
                    message: "One or more selected FAQs are invalid or do not belong to your company"
                });
            }
        }

        if (
            updateData.selectedDocuments !== undefined && 
            (
                !Array.isArray(updateData.selectedDocuments) ||
                updateData.selectedDocuments.some(
                    (id) =>     typeof id !== "string" || !id.trim()
                )
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid document selection"
            });
        }

        if (updateData.selectedDocuments !== undefined) {
            const documentsCount = await Document.countDocuments({
                _id: { $in: updateData.selectedDocuments },
                companyId: req.user.companyId
            });
            if (documentsCount !== updateData.selectedDocuments.length) {
                return res.status(400).json({
                    success: false,
                    message: "One or more selected documents are invalid or do not belong to your company"
                });
            }
        }

        const existingAgent = await Agent.findOne({
            _id: agentId,
            companyId: req.user.companyId
        });

        if (!existingAgent) {
            return res.status(404).json({
            success: false,
            message: "Agent not found"
            });
        }

        const updatedAgent = await Agent.findOneAndUpdate(
            {
                _id: agentId,
                companyId: req.user.companyId
            },
            { $set: updateData },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        return res.status(200).json({
            success:true,
            message: "Agent updated successfully",
            agent: updatedAgent
        })

    } catch(error) {
        console.error("Update Agent Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to update agent"
        });
    }
};

// Use: to delete agent 
// Method: DELETE
// /api/agents/:agentId
export const deleteAgentController = async (req, res) => {
    try{
        const { agentId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(agentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Agent ID"
            });
        }

        const existingAgent = await Agent.findOne({
            _id: agentId,
            companyId: req.user.companyId
        });

        if (!existingAgent) {
            return res.status(404).json({
                success: false,
                message: "Agent not found"
            });
        }

        await Agent.findOneAndDelete({
            _id: agentId,
            companyId: req.user.companyId
        });

        return res.status(200).json({
            success: true,
            message: "Agent deleted successfully"
        });

    } catch(error) {
        console.error("Delete Agent Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to delete agent"
        });
    }
};
