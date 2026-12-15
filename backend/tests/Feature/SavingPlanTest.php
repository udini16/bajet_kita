<?php

namespace Tests\Feature;

use App\Models\SavingPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SavingPlanTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_create_saving_plan(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/saving_plans', [
            'name' => 'Emergency Fund',
            'target_amount' => 5000,
        ]);

        $response->assertCreated()
            ->assertJsonFragment([
                'name' => 'Emergency Fund',
                'target_amount' => 5000,
            ]);

        $this->assertDatabaseHas('saving_plans', [
            'user_id' => $user->id,
            'name' => 'Emergency Fund',
        ]);
    }

    public function test_saving_plan_rejects_zero_target_amount(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/saving_plans', [
            'name' => 'Invalid Plan',
            'target_amount' => 0,
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['target_amount']);
    }

    public function test_user_can_update_own_saving_plan(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $plan = SavingPlan::create([
            'user_id' => $user->id,
            'name' => 'Vacation',
            'target_amount' => 2000,
        ]);

        $response = $this->putJson("/api/saving_plans/{$plan->id}", [
            'name' => 'Japan Trip',
            'target_amount' => 3500.50,
        ]);

        $response->assertOk()
            ->assertJsonFragment([
                'id' => $plan->id,
                'name' => 'Japan Trip',
            ]);

        $this->assertDatabaseHas('saving_plans', [
            'id' => $plan->id,
            'name' => 'Japan Trip',
            'target_amount' => 3500.50,
        ]);
    }

    public function test_user_cannot_update_another_users_saving_plan(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        $plan = SavingPlan::create([
            'user_id' => $owner->id,
            'name' => 'Owner Plan',
            'target_amount' => 1000,
        ]);

        Sanctum::actingAs($otherUser);

        $this->putJson("/api/saving_plans/{$plan->id}", [
            'name' => 'Hacked Plan',
        ])->assertNotFound();

        $this->assertDatabaseHas('saving_plans', [
            'id' => $plan->id,
            'name' => 'Owner Plan',
        ]);
    }

    public function test_user_can_delete_own_saving_plan_and_contributions(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $plan = SavingPlan::create([
            'user_id' => $user->id,
            'name' => 'New Laptop',
            'target_amount' => 4000,
        ]);

        $plan->contributions()->create([
            'user_id' => $user->id,
            'amount' => 500,
            'date' => '2026-10-01',
            'description' => 'Initial deposit',
        ]);

        $this->deleteJson("/api/saving_plans/{$plan->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('saving_plans', ['id' => $plan->id]);
        $this->assertDatabaseMissing('saving_contributions', ['saving_plan_id' => $plan->id]);
    }

    public function test_user_cannot_delete_another_users_saving_plan(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        $plan = SavingPlan::create([
            'user_id' => $owner->id,
            'name' => 'Protected Plan',
            'target_amount' => 1500,
        ]);

        Sanctum::actingAs($otherUser);

        $this->deleteJson("/api/saving_plans/{$plan->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('saving_plans', ['id' => $plan->id]);
    }
}
