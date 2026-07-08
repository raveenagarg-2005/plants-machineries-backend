import { validateObjectId } from "../../../utils/mongo.helper";
import { Request, Response } from "express";
import { userService } from "../services/user.service";



class UserController {

    async getUserById(req: Request, res: Response) {
        const userId = validateObjectId(req.params.id);
        const result = await userService.getUserById({
            userId,
        })

        return res.sendApiResponse({
            data: result,
            raw: true
        })

    }

    async updateUserByAdmin(req: Request, res: Response) {

        const userId = validateObjectId(req?.params?.id);

        const result = await userService.updateUserByAdmin({
            userId,
            payload: req.body
        })

        res.json(result);

    }

    async deleteUserByAdmin(req: Request, res: Response) {
        const userId = validateObjectId(req.params.id);

        await userService.deleteUserByAdmin({
            userId,
        })


        // if (
        //     req.user!.id !== (user!._id as unknown as string).toString() &&
        //     req.user!.role !== "admin"
        // ) {
        //     res.status(403).json({ error: "Not authorized" });
        //     return;
        // }
        return res.sendApiResponse({
            message: "User deleted successfully"
        });

    }

    async statusChangeUserByIdAdmin(
        req: Request, res: Response
    ) {

        const userId = validateObjectId(req.params.id);

        const result = await userService.statusChangeUserByIdAdmin({
            userId,
        })

        res.json(result);

    }

    async getAllUsers(req: Request, res: Response) {
        const userId = req.user._id;
        const {
            page = 1,
            limit = 10,
            searchTerm = "",
            role = "",
            status = "",
            sortKey = "createdAt",
            sortOrder = "desc",
            isVerified = ""
        } = req.query;
        const result = await userService.getAllUsers({
            adminUserId: userId,
            query: {
                page,
                limit,
                searchTerm,
                role,
                status,
                sortKey,
                sortOrder,
                isVerified
            }
        })

        return res.sendApiResponse({
            data: result,
            raw: true
        })

    }

    async updateMyProfile(req: Request, res: Response) {

        const userId = req.user._id;
        const disallowedFields = [
            "role",
            "status",
            "isVerified",
            "isEmailVerified",
            "password",
            "devices",
        ];

        disallowedFields.forEach((field) => delete req.body[field]);

        await userService.updateMyProfile({
            userId,
            payload: req.body
        })

        return res.sendApiResponse({
            message: "Profile Updated Successfully"
        })

    }
}

export const userController = new UserController();
