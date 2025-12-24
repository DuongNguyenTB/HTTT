const User = require('../models/auth.model')
const Book = require('../models/book.model')
const BorrowTransaction = require('../models/borrow_transactions.model')
const Notification = require('../models/notification.model')

const borrowBook = async (req, res) =>{
    try{
        const {user_id, book_id, days} = req.body;
        const user = await User.findById(user_id);
        if(!user){
            return res.status(422).json({message: "nguoi dung chua dang nhap"})
        }
        const book = await Book.findById(book_id);
        if(!book){
            return res.status(422).json({message: "Book not found"})
        }
        if(book.stock <= 0){
            return res.status(400).json({message: "Book is out of stock"})
        }
        const borrow = await BorrowTransaction.create({
            user_id,
            book_id,
            borrow_date: new Date(),
            due_date: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
            status: "borrowed"
        });
        book.stock -= 1;
        await book.save(); 
        return res.status(200).json({ message: "Borrow successfully", borrow })
    }catch(err){
        return res.status(500).json({message: err.message})
    }
};

const returnBook = async (req, res) =>{
    const {borrow_id} = req.body;
    const borrow = await BorrowTransaction.findById(borrow_id);
    if(!borrow){
        return res.status(400).json({message: "Transaction book not found"})
    }
    if(borrow.status === "returned"){
        return res.status(400).json({message: "Book already returned"})
    }
    const book = await Book.findById(borrow.book_id);
    if(!book){
        return res.status(400).json({message: "Book not found"})
    }
    borrow.return_date = new Date();
    borrow.status = "returned";
    await borrow.save()
    book.stock += 1;
    await book.save();
    return res.status(200).json({message: "Returned", borrow})
}

const getAllTranSactions = async (req, res) =>{
    try{
        const transaction = await BorrowTransaction.find()
            .populate('book_id', 'title')
            .populate('user_id', 'name')
        return res.status(200).json({message:"Get all transaction successfully", data: transaction})
    }catch(e){
        return res.status(500).json({message: "Khong the ket noi den database"})
    }
}

const getUserTransactions = async (req, res) =>{
    try{
        const { userId } = req.params;
        if(!userId) return res.status(400).json({message: 'userId is required'});
        const transactions = await BorrowTransaction.find({ user_id: userId })
            .populate('book_id', 'title author')
            .populate('user_id', 'name email');
        return res.status(200).json({ message: 'Get user transactions successfully', data: transactions });
    }catch(e){
        return res.status(500).json({message: 'Cannot fetch transactions', error: e.message});
    }
}

const cancelTransaction = async (req, res) =>{
    try{
        const { id } = req.params;
        const tx = await BorrowTransaction.findById(id);
        if(!tx) return res.status(404).json({message: 'Transaction not found'});
        if(tx.status !== 'borrowed') return res.status(400).json({message: 'Cannot cancel transaction in current status'});

        tx.status = 'cancelled';
        await tx.save();

        // restore book stock
        const book = await Book.findById(tx.book_id);
        if(book){ book.stock += 1; await book.save(); }

        // notify admin
        try{ await Notification.create({ type: 'transaction_cancelled', message: `User ${tx.user_id} cancelled borrow ${tx._id}`, user_id: tx.user_id, data: { transactionId: tx._id, bookId: tx.book_id } }); }catch(nerr){ console.error(nerr); }

        return res.status(200).json({message: 'Transaction cancelled', data: tx});
    }catch(e){
        return res.status(500).json({message: 'Cannot cancel transaction', error: e.message});
    }
}

// Create a request (return or cancel) from user; requires body: { type: 'return'|'cancel', reason }
const requestTransaction = async (req, res) =>{
    try{
        const { id } = req.params;
        const { type, reason } = req.body;
        if(!['return','cancel'].includes(type)) return res.status(400).json({message: 'Invalid request type'});
        const tx = await BorrowTransaction.findById(id);
        if(!tx) return res.status(404).json({message: 'Transaction not found'});
        if(tx.request && tx.request.status === 'pending') return res.status(400).json({message: 'There is already a pending request for this transaction'});

        tx.request = { type: type, reason: reason || '', status: 'pending', requested_at: new Date() };
        await tx.save();

        // create notification for admin
        try{ await Notification.create({ type: 'transaction_request', message: `User ${tx.user_id} requested ${type} for ${tx._id}`, user_id: tx.user_id, data: { transactionId: tx._id, type } }); }catch(e){console.error(e)}

        return res.status(200).json({message: 'Request submitted', data: tx});
    }catch(e){
        return res.status(500).json({message: 'Cannot submit request', error: e.message});
    }
}

// Admin approves/rejects a request: POST body { action: 'approve'|'reject', adminId }
const processRequest = async (req, res) =>{
    try{
        const { id } = req.params;
        const { action, adminId } = req.body;
        if(!['approve','reject'].includes(action)) return res.status(400).json({message: 'Invalid action'});
        const tx = await BorrowTransaction.findById(id);
        if(!tx) return res.status(404).json({message: 'Transaction not found'});
        if(!tx.request || tx.request.status !== 'pending') return res.status(400).json({message: 'No pending request'});

        if(action === 'approve'){
            if(tx.request.type === 'cancel'){
                tx.status = 'cancelled';
                const book = await Book.findById(tx.book_id);
                if(book){ book.stock += 1; await book.save(); }
            } else if(tx.request.type === 'return'){
                tx.status = 'returned';
                tx.return_date = new Date();
                const book = await Book.findById(tx.book_id);
                if(book){ book.stock += 1; await book.save(); }
            }
            tx.request.status = 'approved';
            tx.request.processed_at = new Date();
            tx.request.processed_by = adminId || null;
            await tx.save();
            return res.status(200).json({message: 'Request approved', data: tx});
        } else {
            tx.request.status = 'rejected';
            tx.request.processed_at = new Date();
            tx.request.processed_by = adminId || null;
            await tx.save();
            return res.status(200).json({message: 'Request rejected', data: tx});
        }
    }catch(e){
        return res.status(500).json({message: 'Cannot process request', error: e.message});
    }
}

module.exports = {
    borrowBook,
    returnBook,
    getAllTranSactions,
    getUserTransactions,
    cancelTransaction,
    requestTransaction,
    processRequest,
}