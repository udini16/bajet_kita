<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\IncomeController;
use App\Http\Controllers\SavingPlanController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/check-email', [AuthController::class, 'checkEmail']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
Route::post('/reset-password', [AuthController::class, 'resetPassword']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/profile/picture', [AuthController::class, 'updateProfilePicture']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::put('/profile/password', [AuthController::class, 'updatePassword']);
    Route::delete('/profile', [AuthController::class, 'deleteAccount']);
    
    Route::apiResource('categories', CategoryController::class)->except(['show']);
    Route::apiResource('expenses', ExpenseController::class);
    Route::apiResource('incomes', IncomeController::class);
    Route::apiResource('saving_plans', SavingPlanController::class);
    Route::post('/saving_plans/{id}/funds', [SavingPlanController::class, 'addFunds']);
    Route::put('/saving_plans/{id}/funds/{contributionId}', [SavingPlanController::class, 'updateFund']);
    Route::delete('/saving_plans/{id}/funds/{contributionId}', [SavingPlanController::class, 'deleteFund']);
});
