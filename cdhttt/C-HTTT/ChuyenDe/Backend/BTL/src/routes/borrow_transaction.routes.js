const Router = require('express')

const {borrowBook, returnBook, getAllTranSactions, getUserTransactions, cancelTransaction, requestTransaction, processRequest} = require('../controllers/borrow_transaction.controller')
const router = Router()

router.route('/borrows').post(borrowBook)
router.route('/return_book').post(returnBook)
router.route('/get_all_transaction').get(getAllTranSactions)
router.route('/borrows/user/:userId').get(getUserTransactions)
router.route('/borrows/:id/cancel').post(cancelTransaction)
router.route('/borrows/:id/request').post(requestTransaction)
router.route('/borrows/:id/process').post(processRequest)
module.exports = router